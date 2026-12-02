// Lightweight server-side helpers for Supabase REST API & request utilities

const ipStore = new Map();

export function checkRateLimit(req, keyPrefix = "audit", windowMs = 60_000, maxHits = 10) {
  const ip =
    (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "unknown";
  const key = `${keyPrefix}:${ip}`;
  const now = Date.now();
  const entry = ipStore.get(key) || { count: 0, start: now };
  if (now - entry.start > windowMs) {
    ipStore.set(key, { count: 1, start: now });
    return false;
  }
  entry.count += 1;
  ipStore.set(key, entry);
  return entry.count > maxHits;
}

export function getPublicOrigin(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const proto = req.headers["x-forwarded-proto"] || (host?.includes("localhost") ? "http" : "https");
  if (host) return `${proto}://${host}`;
  return "https://www.vibenova.in";
}

export function hasSupabaseConfig() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function getSupabaseDashboardLink(table, recordId) {
  const url = String(process.env.SUPABASE_URL || "").trim();
  const match = url.match(/^https:\/\/([a-z0-9-]+)\.supabase\.co/i);
  if (!match) return recordId ? `Supabase ${table} ID: ${recordId}` : "";
  const projectRef = match[1];
  return `https://supabase.com/dashboard/project/${projectRef}/editor?schema=public&table=${encodeURIComponent(table)}`;
}

export async function supabaseFetch(path, { method = "GET", body = null, prefer = "" } = {}) {
  const baseUrl = String(process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!baseUrl || !serviceKey) {
    throw new Error("Supabase environment variables are missing.");
  }

  const headers = {
    apikey: serviceKey,
    "Content-Type": "application/json",
  };
  // Send Bearer header only for legacy JWT service_role keys; sb_secret_ keys authenticate via apikey.
  if (serviceKey.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${serviceKey}`;
  }
  if (prefer) headers.Prefer = prefer;

  const res = await fetch(`${baseUrl}/rest/v1${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }

  if (!res.ok) {
    const err = new Error(`Supabase REST ${res.status}: ${text}`);
    err.status = res.status;
    err.details = json;
    throw err;
  }

  return json;
}
