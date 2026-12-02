// POST /api/audit-session — calculate and store instant 6-step Growth Audit session in Supabase
// GET  /api/audit-session?id=...&t=... — verify token and retrieve saved session server-side

import crypto from "node:crypto";
import {
  buildWhatsAppDraftUrl,
  calculateAuditResult,
  SCORE_BANDS,
} from "../lib/audit-engine.js";
import {
  checkRateLimit,
  getPublicOrigin,
  hasSupabaseConfig,
  supabaseFetch,
} from "../lib/supabase-rest.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function attachBandMessage(row) {
  const band = SCORE_BANDS.find((b) => b.label === row.maturity_band) || SCORE_BANDS[0];
  return {
    ...row,
    band_message: row.band_message || band.message,
  };
}

export default async function handler(req, res) {
  if (req.method === "GET") {
    const auditId = String(req.query?.id || "").trim();
    const token = String(req.query?.t || "").trim();

    if (!auditId || !token || !UUID_RE.test(auditId) || token.length < 16) {
      return res.status(400).json({ error: "Valid audit ID and access token are required." });
    }

    if (!hasSupabaseConfig()) {
      return res.status(404).json({
        error: "Supabase is not configured on this deployment.",
        supabaseConfigured: false,
      });
    }

    try {
      const rows = await supabaseFetch(
        `/audit_sessions?id=eq.${encodeURIComponent(auditId)}&result_token=eq.${encodeURIComponent(token)}&select=id,created_at,business_type,primary_goal,website_score,search_score,social_score,enquiries_score,overall_score,maturity_band,biggest_gap,quick_wins,recommendation&limit=1`
      );

      if (!Array.isArray(rows) || !rows.length) {
        return res.status(404).json({ error: "Audit result not found or token invalid." });
      }

      const session = attachBandMessage(rows[0]);
      const origin = getPublicOrigin(req);
      const resultUrl = `${origin}/audit/results/${session.id}?t=${encodeURIComponent(token)}`;
      const waNumber = process.env.VIBENOVA_WHATSAPP_NUMBER || "";
      const whatsappDraftUrl = buildWhatsAppDraftUrl({
        whatsappNumber: waNumber,
        session,
        report: null,
        resultUrl,
      });

      return res.status(200).json({
        ok: true,
        persisted: true,
        session,
        resultUrl,
        whatsappConfigured: Boolean(waNumber),
        whatsappDraftUrl,
      });
    } catch (err) {
      console.error("Failed to load audit session:", err);
      return res.status(502).json({ error: "Could not load audit session." });
    }
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (checkRateLimit(req, "audit-session", 60_000, 15)) {
    return res.status(429).json({ error: "Too many requests. Please try again shortly." });
  }

  const body = req.body || {};
  if (body.website_hp) {
    return res.status(200).json({ ok: true });
  }

  const calc = calculateAuditResult(body);
  if (calc.error) {
    return res.status(400).json({ error: calc.error });
  }

  const resultToken = crypto.randomBytes(24).toString("hex");
  const origin = getPublicOrigin(req);
  const waNumber = process.env.VIBENOVA_WHATSAPP_NUMBER || "";

  const rowPayload = {
    business_type: calc.business_type,
    primary_goal: calc.primary_goal,
    website_score: calc.website_score,
    search_score: calc.search_score,
    social_score: calc.social_score,
    enquiries_score: calc.enquiries_score,
    overall_score: calc.overall_score,
    maturity_band: calc.maturity_band,
    biggest_gap: calc.biggest_gap,
    quick_wins: calc.quick_wins,
    recommendation: calc.recommendation,
    result_token: resultToken,
  };

  if (!hasSupabaseConfig()) {
    const localId = crypto.randomUUID();
    const session = attachBandMessage({ id: localId, created_at: new Date().toISOString(), ...rowPayload });
    delete session.result_token;
    const resultUrl = `${origin}/audit/results/${localId}?t=${resultToken}`;
    const whatsappDraftUrl = buildWhatsAppDraftUrl({
      whatsappNumber: waNumber,
      session,
      report: null,
      resultUrl,
    });

    return res.status(200).json({
      ok: true,
      persisted: false,
      auditId: localId,
      resultToken,
      resultUrl,
      session,
      whatsappConfigured: Boolean(waNumber),
      whatsappDraftUrl,
    });
  }

  try {
    const inserted = await supabaseFetch("/audit_sessions", {
      method: "POST",
      prefer: "return=representation",
      body: rowPayload,
    });

    const created = Array.isArray(inserted) ? inserted[0] : inserted;
    if (!created?.id) {
      throw new Error("Supabase did not return an audit_sessions row ID.");
    }

    const session = attachBandMessage({
      id: created.id,
      created_at: created.created_at,
      business_type: created.business_type,
      primary_goal: created.primary_goal,
      website_score: created.website_score,
      search_score: created.search_score,
      social_score: created.social_score,
      enquiries_score: created.enquiries_score,
      overall_score: created.overall_score,
      maturity_band: created.maturity_band,
      biggest_gap: created.biggest_gap,
      quick_wins: created.quick_wins,
      recommendation: created.recommendation,
    });

    const resultUrl = `${origin}/audit/results/${created.id}?t=${resultToken}`;
    const whatsappDraftUrl = buildWhatsAppDraftUrl({
      whatsappNumber: waNumber,
      session,
      report: null,
      resultUrl,
    });

    return res.status(200).json({
      ok: true,
      persisted: true,
      auditId: created.id,
      resultToken,
      resultUrl,
      session,
      whatsappConfigured: Boolean(waNumber),
      whatsappDraftUrl,
    });
  } catch (err) {
    console.error("Failed to create audit session in Supabase:", err);
    return res.status(502).json({ error: "Could not save audit session." });
  }
}
