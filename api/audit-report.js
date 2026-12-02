// POST /api/audit-report — store detailed Growth Report intake in Supabase,
// send visitor confirmation + founder alert emails, create optional Notion lead,
// and build full-context pre-filled WhatsApp URL.

import {
  buildWhatsAppDraftUrl,
  isValidEmail,
  normalizeOptionalUrl,
} from "../lib/audit-engine.js";
import {
  checkRateLimit,
  getPublicOrigin,
  getSupabaseDashboardLink,
  hasSupabaseConfig,
  supabaseFetch,
} from "../lib/supabase-rest.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function sendResendEmail({ apiKey, from, to, replyTo, subject, text }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: Array.isArray(to) ? to : [to],
      reply_to: replyTo || undefined,
      subject,
      text,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    console.warn("Resend API error:", errText);
    return false;
  }
  return true;
}

async function createNotionAuditLead({ report, session, resultUrl, supabaseRecordId }) {
  const notionKey = process.env.NOTION_API_KEY || process.env.NOTION_TOKEN;
  const databaseId = process.env.NOTION_LEADS_DATABASE_ID || process.env.NOTION_DATABASE_ID;
  if (!notionKey || !databaseId) {
    return { created: false, pageId: null, url: null };
  }

  const summaryText = [
    `Business: ${report.business_name} (${session.business_type})`,
    `Contact: ${report.name} | ${report.email} | ${report.phone}`,
    `Overall Score: ${session.overall_score}/100 (${session.maturity_band})`,
    `Biggest Gap: ${session.biggest_gap}`,
    `Pillars: Website ${session.website_score}/3 | Search ${session.search_score}/3 | Social ${session.social_score}/3 | Enquiries ${session.enquiries_score}/3`,
    `Primary Goal: ${session.primary_goal}`,
    `Ideal Customer: ${report.target_customer}`,
    `Main Problem: ${report.main_problem}`,
    `Timeline: ${report.timeline}`,
    `Monthly Enquiries: ${report.monthly_enquiries || "Not provided"}`,
    `Marketing Spend: ${report.marketing_spend || "Not provided"}`,
    `Website: ${report.website_url || "Not provided"}`,
    `Google Maps: ${report.google_maps_url || "Not provided"}`,
    `Social Links: ${report.social_links || "Not provided"}`,
    `Audit Result URL: ${resultUrl}`,
    `Supabase Record ID: ${supabaseRecordId || "Not saved"}`,
  ]
    .join("\n")
    .slice(0, 1900);

  const postPage = (properties) =>
    fetch("https://api.notion.com/v1/pages", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${notionKey}`,
        "Content-Type": "application/json",
        "Notion-Version": "2022-06-28",
      },
      body: JSON.stringify({
        parent: { database_id: databaseId },
        properties,
        children: [
          {
            object: "block",
            type: "paragraph",
            paragraph: { rich_text: [{ type: "text", text: { content: summaryText } }] },
          },
        ],
      }),
    });

  // 1. Primary Notion schema specified by brief
  const primaryProps = {
    Name: { title: [{ text: { content: `${report.name} — ${report.business_name}`.slice(0, 180) } }] },
    Business: { rich_text: [{ text: { content: report.business_name.slice(0, 180) } }] },
    Email: { email: report.email },
    Phone: { phone_number: report.phone.slice(0, 40) },
    Source: { select: { name: "Growth Audit" } },
    Score: { number: Number(session.overall_score) || 0 },
    "Biggest Gap": { select: { name: String(session.biggest_gap || "Enquiry Handling").slice(0, 90) } },
    "Primary Goal": { rich_text: [{ text: { content: String(session.primary_goal || "").slice(0, 180) } }] },
    Timeline: { select: { name: report.timeline.slice(0, 90) } },
    "Lead Status": { select: { name: "New" } },
    "Report Status": { select: { name: "Requested" } },
    "Audit Result URL": { url: resultUrl },
    "Supabase Record ID": { rich_text: [{ text: { content: String(supabaseRecordId || "local").slice(0, 120) } }] },
  };

  let res = await postPage(primaryProps);
  if (res.status === 400) {
    // 2. Fallback compatible with existing VibeNova "Leads" database properties
    const fallbackProps = {
      Lead: { title: [{ text: { content: report.business_name.slice(0, 180) } }] },
      Stage: { select: { name: "New" } },
      Industry: { rich_text: [{ text: { content: String(session.business_type || "Other").slice(0, 90) } }] },
      "Contact Name": { rich_text: [{ text: { content: report.name.slice(0, 180) } }] },
      Email: { email: report.email },
      Phone: { phone_number: report.phone.slice(0, 40) },
      "Next Action": { select: { name: "Send audit report" } },
      "Last contactd": { date: { start: new Date().toISOString().slice(0, 10) } },
      Notes: { rich_text: [{ text: { content: `Score: ${session.overall_score}/100 (${session.maturity_band}) | Gap: ${session.biggest_gap}`.slice(0, 1800) } }] },
    };
    if (report.website_url) {
      fallbackProps.Website = { url: report.website_url };
    }
    res = await postPage(fallbackProps);
  }

  if (!res.ok) {
    const errText = await res.text();
    console.warn("Notion audit lead creation failed:", errText);
    return { created: false, pageId: null, url: null };
  }

  const data = await res.json();
  return {
    created: true,
    pageId: data?.id || null,
    url: data?.url || null,
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (checkRateLimit(req, "audit-report", 60_000, 6)) {
    return res.status(429).json({ error: "Too many submissions. Please wait a minute and try again." });
  }

  const body = req.body || {};
  if (body.website_hp) {
    return res.status(200).json({ ok: true });
  }

  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim();
  const phone = String(body.phone || "").trim();
  const business_name = String(body.business_name || "").trim();
  const target_customer = String(body.target_customer || "").trim();
  const main_problem = String(body.main_problem || "").trim();
  const timeline = String(body.timeline || "").trim();
  const monthly_enquiries = String(body.monthly_enquiries || "").trim();
  const marketing_spend = String(body.marketing_spend || "").trim();
  const social_links = String(body.social_links || "").trim();
  const consent = body.consent === true;

  if (!name || !email || !phone || !business_name || !target_customer || !main_problem || !timeline || !consent) {
    return res.status(400).json({
      error: "Please complete all required fields and confirm consent.",
    });
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: "Please enter a valid business email address." });
  }

  const websiteCheck = normalizeOptionalUrl(body.website_url);
  if (!websiteCheck.ok) {
    return res.status(400).json({ error: "Please enter a valid Website URL (including https:// or domain.com)." });
  }

  const mapsCheck = normalizeOptionalUrl(body.google_maps_url);
  if (!mapsCheck.ok) {
    return res.status(400).json({ error: "Please enter a valid Google Business Profile or Maps URL." });
  }

  const auditSessionId = String(body.audit_session_id || "").trim();
  const resultToken = String(body.result_token || "").trim();
  const origin = getPublicOrigin(req);
  const resultUrl = auditSessionId && resultToken
    ? `${origin}/audit/results/${auditSessionId}?t=${encodeURIComponent(resultToken)}`
    : `${origin}/audit`;

  let session = body.sessionSnapshot || null;
  let supabaseRecordId = null;
  let supabaseSaved = false;

  if (hasSupabaseConfig()) {
    if (!UUID_RE.test(auditSessionId) || resultToken.length < 16) {
      return res.status(400).json({ error: "Invalid audit session reference." });
    }

    try {
      const rows = await supabaseFetch(
        `/audit_sessions?id=eq.${encodeURIComponent(auditSessionId)}&result_token=eq.${encodeURIComponent(resultToken)}&select=*&limit=1`
      );
      if (!Array.isArray(rows) || !rows.length) {
        return res.status(404).json({ error: "Matching audit session was not found." });
      }
      session = rows[0];

      const inserted = await supabaseFetch("/audit_report_requests", {
        method: "POST",
        prefer: "return=representation",
        body: {
          audit_session_id: auditSessionId,
          name,
          email,
          phone,
          business_name,
          website_url: websiteCheck.value || null,
          google_maps_url: mapsCheck.value || null,
          social_links: social_links || null,
          target_customer,
          main_problem,
          monthly_enquiries: monthly_enquiries || null,
          marketing_spend: marketing_spend || null,
          timeline,
          consent_timestamp: new Date().toISOString(),
          lead_status: "New",
          report_status: "Requested",
        },
      });

      const created = Array.isArray(inserted) ? inserted[0] : inserted;
      supabaseRecordId = created?.id || null;
      supabaseSaved = Boolean(supabaseRecordId);
    } catch (err) {
      console.error("Supabase report insert error:", err);
      return res.status(502).json({ error: "Could not store your report request securely." });
    }
  } else if (!session) {
    return res.status(400).json({ error: "Audit snapshot data is missing." });
  }

  const reportData = {
    name,
    email,
    phone,
    business_name,
    website_url: websiteCheck.value,
    google_maps_url: mapsCheck.value,
    social_links,
    target_customer,
    main_problem,
    monthly_enquiries,
    marketing_spend,
    timeline,
  };

  // Optional Notion Lead creation
  const notionResult = await createNotionAuditLead({
    report: reportData,
    session,
    resultUrl,
    supabaseRecordId,
  });

  if (supabaseSaved && notionResult.pageId) {
    supabaseFetch(`/audit_report_requests?id=eq.${encodeURIComponent(supabaseRecordId)}`, {
      method: "PATCH",
      body: { notion_page_id: notionResult.pageId },
    }).catch((e) => console.warn("Could not store notion_page_id back in Supabase:", e));
  }

  // Emails via Resend
  const resendKey = process.env.RESEND_API_KEY;
  const resendFrom = process.env.RESEND_FROM || "VibeNova <growth@vibenova.in>";
  const founderEmail = process.env.FOUNDER_EMAIL || "growth@vibenova.in";
  let visitorConfirmationSent = false;
  let internalNotificationSent = false;

  if (resendKey) {
    const visitorBody = [
      `Hi ${name},`,
      "",
      "Thanks for completing the VibeNova Growth Audit. We have received your request and will review the public links you shared before confirming the next step.",
      "",
      `Business: ${business_name}`,
      `Overall Growth Snapshot: ${session.overall_score}/100 (${session.maturity_band})`,
      `Biggest gap: ${session.biggest_gap}`,
      `Your saved snapshot: ${resultUrl}`,
      "",
      "Note: This snapshot reflects your self-reported answers, not a guaranteed business outcome.",
      "",
      "— VibeNova (https://www.vibenova.in)",
    ].join("\n");

    const supabaseLink = getSupabaseDashboardLink("audit_report_requests", supabaseRecordId);
    const internalBody = [
      "NEW DETAILED GROWTH AUDIT REQUEST",
      "================================",
      `Name: ${name}`,
      `Email: ${email}`,
      `Phone / WhatsApp: ${phone}`,
      `Business Name: ${business_name}`,
      `Business Type: ${session.business_type}`,
      "",
      "GROWTH CONTEXT",
      `Primary Goal: ${session.primary_goal}`,
      `Ideal Customer: ${target_customer}`,
      `Stated Main Problem: ${main_problem}`,
      `Timeline: ${timeline}`,
      `Monthly Enquiries: ${monthly_enquiries || "Not provided"}`,
      `Monthly Marketing Spend: ${marketing_spend || "Not provided"}`,
      "",
      "AUDIT SCORES",
      `Overall Score: ${session.overall_score}/100 (${session.maturity_band})`,
      `Biggest Gap: ${session.biggest_gap}`,
      `- Website & Conversion: ${session.website_score}/3`,
      `- Search & Visibility: ${session.search_score}/3`,
      `- Content & Social: ${session.social_score}/3`,
      `- Enquiry Handling: ${session.enquiries_score}/3`,
      "",
      "PUBLIC LINKS",
      `Website: ${websiteCheck.value || "Not provided"}`,
      `Google Maps / GBP: ${mapsCheck.value || "Not provided"}`,
      `Social Links: ${social_links || "Not provided"}`,
      "",
      "RECORDS",
      `Audit Result URL: ${resultUrl}`,
      `Supabase Record ID: ${supabaseRecordId || "Not persisted (env missing)"}`,
      supabaseLink ? `Supabase Dashboard: ${supabaseLink}` : null,
      notionResult.url ? `Notion Lead: ${notionResult.url}` : "Notion Lead: Not created",
    ]
      .filter(Boolean)
      .join("\n");

    const [vOk, iOk] = await Promise.all([
      sendResendEmail({
        apiKey: resendKey,
        from: resendFrom,
        to: email,
        replyTo: founderEmail,
        subject: "Your VibeNova Growth Report request is in",
        text: visitorBody,
      }),
      sendResendEmail({
        apiKey: resendKey,
        from: resendFrom,
        to: founderEmail,
        replyTo: email,
        subject: "New detailed Growth Audit request",
        text: internalBody,
      }),
    ]);

    visitorConfirmationSent = vOk;
    internalNotificationSent = iOk;
  }

  // Optional webhook / Telegram instant alerts
  const notifyTasks = [];
  if (process.env.NOTIFY_WEBHOOK_URL) {
    notifyTasks.push(
      fetch(process.env.NOTIFY_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: `New Detailed Growth Audit: ${business_name} (${name}, ${phone}) — ${session.overall_score}/100 | Gap: ${session.biggest_gap} | Timeline: ${timeline}`,
        }),
      }).catch(() => {})
    );
  }
  if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
    notifyTasks.push(
      fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: process.env.TELEGRAM_CHAT_ID,
          text: `New Detailed Growth Audit:\n${business_name} (${name})\n${phone} | ${email}\nScore: ${session.overall_score}/100 (${session.maturity_band})\nGap: ${session.biggest_gap}\nProblem: ${main_problem}`,
        }),
      }).catch(() => {})
    );
  }
  await Promise.allSettled(notifyTasks);

  const waNumber = process.env.VIBENOVA_WHATSAPP_NUMBER || "";
  const whatsappDraftUrl = buildWhatsAppDraftUrl({
    whatsappNumber: waNumber,
    session,
    report: reportData,
    resultUrl,
  });

  return res.status(200).json({
    ok: true,
    supabaseSaved,
    reportId: supabaseRecordId,
    notion: notionResult,
    emails: {
      visitorConfirmationSent,
      internalNotificationSent,
    },
    whatsappConfigured: Boolean(waNumber),
    whatsappDraftUrl,
  });
}
