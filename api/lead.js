// Unified Lead Capture Serverless Endpoint for Vercel (/api/lead and /api/audit)
// Environment variables supported (all server-side only):
//   NOTION_TOKEN         - Required: Notion internal integration secret
//   NOTION_DATABASE_ID   - Required: Target Notion Leads database ID
//   NOTIFY_WEBHOOK_URL   - Optional: Slack/Discord/webhook for instant alert
//   TELEGRAM_BOT_TOKEN   - Optional: Telegram bot token for instant alert
//   TELEGRAM_CHAT_ID     - Optional: Telegram chat ID for instant alert
//   RESEND_API_KEY       - Optional: Resend API key for founder alert + visitor auto-reply
//   RESEND_FROM          - Optional: Verified sender address (e.g. "VibeNova <growth@vibenova.in>")
//   FOUNDER_EMAIL        - Optional: Override founder alert recipient (defaults to growth@vibenova.in)

const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 6;
const ipHits = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const entry = ipHits.get(ip) || { count: 0, start: now };
  if (now - entry.start > RATE_LIMIT_WINDOW_MS) {
    ipHits.set(ip, { count: 1, start: now });
    return false;
  }
  entry.count += 1;
  ipHits.set(ip, entry);
  return entry.count > RATE_LIMIT_MAX;
}

function normalizeUrl(raw) {
  const val = String(raw || "").trim();
  if (!val) return "";
  try {
    const withScheme = /^https?:\/\//i.test(val) ? val : `https://${val}`;
    const u = new URL(withScheme);
    return u.href;
  } catch {
    return "";
  }
}

function addDaysIso(days) {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

async function createNotionLead(notionToken, databaseId, baseProps, extraProps, summaryLines) {
  const blocks = [];
  const fullText = summaryLines.slice(0, 5400);
  for (let i = 0; i < fullText.length; i += 1900) {
    blocks.push({
      object: "block",
      type: "paragraph",
      paragraph: {
        rich_text: [{ type: "text", text: { content: fullText.slice(i, i + 1900) } }],
      },
    });
  }

  const attempt = async (properties) =>
    fetch("https://api.notion.com/v1/pages", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${notionToken}`,
        "Content-Type": "application/json",
        "Notion-Version": "2022-06-28",
      },
      body: JSON.stringify({
        parent: { database_id: databaseId },
        properties,
        children: blocks,
      }),
    });

  // First try with optional properties (Next Action Date, etc.)
  let res = await attempt({ ...baseProps, ...extraProps });
  if (res.status === 400) {
    const errText = await res.text();
    console.warn("Notion rejected extended properties, retrying with core schema:", errText);
    res = await attempt(baseProps);
  }
  return res;
}

async function notifyFounder({ title, summary, visitorEmail, visitorName, isAudit }) {
  const tasks = [];

  if (process.env.NOTIFY_WEBHOOK_URL) {
    tasks.push(
      fetch(process.env.NOTIFY_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: `${title}\n${summary}` }),
      }).catch((e) => console.warn("Webhook notify failed:", e))
    );
  }

  if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
    const tgUrl = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`;
    tasks.push(
      fetch(tgUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: process.env.TELEGRAM_CHAT_ID,
          text: `${title}\n\n${summary}`.slice(0, 4000),
        }),
      }).catch((e) => console.warn("Telegram notify failed:", e))
    );
  }

  if (process.env.RESEND_API_KEY) {
    const from = process.env.RESEND_FROM || "VibeNova Leads <onboarding@resend.dev>";
    const founderTo = process.env.FOUNDER_EMAIL || "growth@vibenova.in";

    tasks.push(
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [founderTo],
          subject: title,
          text: summary,
        }),
      }).catch((e) => console.warn("Resend founder email failed:", e))
    );

    if (visitorEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(visitorEmail)) {
      const replySubject = isAudit
        ? "We received your VibeNova Growth Audit request"
        : "Thanks for reaching out to VibeNova";
      const replyText = [
        `Hi ${visitorName || "there"},`,
        "",
        isAudit
          ? "Thanks for completing the VibeNova Instant Growth Audit. We have received your answers and are reviewing your links now."
          : "Thanks for getting in touch with VibeNova. We have received your enquiry and will respond shortly.",
        "",
        "Expected reply time: Within 1 business hour (Mon–Sat, 10 AM–7 PM IST).",
        "Need a faster reply? Message directly on WhatsApp: https://wa.me/916363609485",
        "",
        "— VibeNova (https://vibenova.in)",
      ].join("\n");

      tasks.push(
        fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from,
            to: [visitorEmail],
            reply_to: founderTo,
            subject: replySubject,
            text: replyText,
          }),
        }).catch((e) => console.warn("Resend auto-reply failed:", e))
      );
    }
  }

  await Promise.allSettled(tasks);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const clientIp =
    (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "unknown";

  if (isRateLimited(clientIp)) {
    return res.status(429).json({ error: "Too many requests. Please try again shortly." });
  }

  const body = req.body || {};

  // Honeypot check (silent success for bots)
  if (body.website_hp) {
    return res.status(200).json({ ok: true });
  }

  const rawSource = String(body.source || "audit").trim().toLowerCase();
  const isEnquiry = rawSource === "automations-form" || rawSource === "contact" || rawSource === "enquiry";

  const name = String(body.name || "").trim();
  const businessName = String(body.businessName || "").trim();
  const whatsapp = String(body.whatsapp || body.phone || "").trim();
  const email = String(body.email || "").trim();
  const enquiry = String(body.enquiry || body.message || "").trim();
  const link = normalizeUrl(body.link);
  const businessType = String(body.businessType || (isEnquiry ? "Direct Enquiry" : "Not specified")).trim();
  const consent = body.consent === true;

  if (isEnquiry) {
    if (!name || (!email && !whatsapp) || !enquiry) {
      return res.status(400).json({
        error: "Name, contact method (email or WhatsApp), and enquiry details are required.",
      });
    }
  } else {
    if (!name || !businessName || !whatsapp || !consent) {
      return res.status(400).json({
        error: "Name, business name, WhatsApp number, and consent are required.",
      });
    }
  }

  const notionToken = process.env.NOTION_TOKEN;
  const databaseId = process.env.NOTION_DATABASE_ID;

  if (!notionToken || !databaseId) {
    return res.status(503).json({
      error: "Lead backend is not configured yet.",
    });
  }

  const utm = body.utm || {};
  const pillarScores = body.pillarScores || {};
  const overall = body.overall ?? "N/A";
  const overallBand = body.overallBand || "N/A";
  const biggestGap = body.biggestGap || "N/A";
  const topFixes = Array.isArray(body.topFixes) ? body.topFixes : [];
  const sourceLabel =
    rawSource === "automations-form"
      ? "Workflow enquiry"
      : rawSource === "contact"
        ? "Contact page"
        : "Website audit";

  const summaryLines = [
    `Source: ${sourceLabel}`,
    `Contact: ${name}${businessName ? ` — ${businessName}` : ""}`,
    whatsapp ? `WhatsApp: ${whatsapp}` : null,
    email ? `Email: ${email}` : null,
    link ? `Website / GBP: ${link}` : null,
    body.selectedPlan ? `Selected Plan: ${body.selectedPlan}` : null,
    `Industry / Type: ${businessType}`,
    isEnquiry ? `Enquiry:\n${enquiry}` : null,
    !isEnquiry ? `Overall Readiness: ${overall}/100 (${overallBand})` : null,
    !isEnquiry ? `Biggest Gap: ${biggestGap}` : null,
    !isEnquiry
      ? `Pillar Scores: Website ${pillarScores.Website ?? "-"}, Google ${pillarScores["Google presence"] ?? "-"}, Social ${pillarScores["Social media"] ?? "-"}, Enquiries ${pillarScores["Enquiry handling"] ?? "-"}`
      : null,
    !isEnquiry && topFixes.length
      ? ["Top 3 Fixes:", ...topFixes.map((f, i) => `${i + 1}. ${f.title} — Quick win: ${f.free_quick_win}`)].join("\n")
      : null,
    utm.utm_source || utm.utm_medium || utm.utm_campaign || utm.utm_content
      ? `UTMs: source=${utm.utm_source || "-"} | medium=${utm.utm_medium || "-"} | campaign=${utm.utm_campaign || "-"} | content=${utm.utm_content || "-"}`
      : null,
    utm.referrer || body.referrer ? `Referrer: ${utm.referrer || body.referrer}` : null,
    utm.landing_page ? `Landing Page: ${utm.landing_page}` : null,
    !isEnquiry && body.answers ? `\nRaw Answers:\n${JSON.stringify(body.answers, null, 2)}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const leadTitle = businessName || name;
  const todayIso = addDaysIso(0);
  const tomorrowIso = addDaysIso(1);

  const baseProperties = {
    Lead: { title: [{ text: { content: leadTitle.slice(0, 180) } }] },
    Stage: { select: { name: "New" } },
    Industry: { rich_text: [{ text: { content: businessType.slice(0, 90) } }] },
    "Contact Name": { rich_text: [{ text: { content: name.slice(0, 180) } }] },
    "Next Action": { select: { name: isEnquiry ? "Follow up enquiry" : "Send audit report" } },
    "Last contactd": { date: { start: todayIso } },
  };

  if (email) {
    baseProperties.Email = { email };
  }

  if (whatsapp) {
    baseProperties.Phone = { phone_number: whatsapp.slice(0, 40) };
  }
  if (link) {
    baseProperties.Website = { url: link };
  }

  const extendedProperties = {
    Source: { select: { name: sourceLabel } },
    "Next Action Date": { date: { start: tomorrowIso } },
  };

  try {
    const notionRes = await createNotionLead(
      notionToken,
      databaseId,
      baseProperties,
      extendedProperties,
      summaryLines
    );

    if (!notionRes.ok) {
      const errText = await notionRes.text();
      console.error("Notion API error:", errText);
      return res.status(502).json({ error: "Could not save lead to Notion CRM." });
    }

    const alertTitle = isEnquiry
      ? `New VibeNova Enquiry: ${name}`
      : `New VibeNova Audit Lead: ${businessName} (${name}) — ${overall}/100`;

    await notifyFounder({
      title: alertTitle,
      summary: summaryLines,
      visitorEmail: email,
      visitorName: name,
      isAudit: !isEnquiry,
    });

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Server error:", err);
    return res.status(500).json({ error: "Unexpected server error." });
  }
}
