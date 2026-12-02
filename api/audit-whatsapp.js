// POST /api/audit-whatsapp — generates a pre-filled WhatsApp draft URL server-side
// using VIBENOVA_WHATSAPP_NUMBER from environment variables so no number is hardcoded.

import { buildWhatsAppDraftUrl } from "../lib/audit-engine.js";
import { getPublicOrigin } from "../lib/supabase-rest.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const waNumber = process.env.VIBENOVA_WHATSAPP_NUMBER || "";
  if (!waNumber) {
    return res.status(200).json({
      ok: true,
      configured: false,
      whatsappDraftUrl: null,
    });
  }

  const body = req.body || {};
  const session = body.session || {};
  const report = body.report || null;
  const origin = getPublicOrigin(req);
  const resultUrl = String(body.resultUrl || `${origin}/audit`).trim();

  const whatsappDraftUrl = buildWhatsAppDraftUrl({
    whatsappNumber: waNumber,
    session,
    report,
    resultUrl,
  });

  return res.status(200).json({
    ok: true,
    configured: Boolean(whatsappDraftUrl),
    whatsappDraftUrl,
  });
}
