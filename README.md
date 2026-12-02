# VibeNova Main Site

Static marketing site + VibeNova Growth Audit & lead-capture serverless endpoints ready for Vercel + Supabase.

## Database Setup (Supabase)

Run `supabase/schema.sql` inside your Supabase SQL Editor to create `audit_sessions` and `audit_report_requests` with Row Level Security enabled.

## Environment Variables (Vercel Project Settings)

| Variable | Required | Description |
| :--- | :--- | :--- |
| `SUPABASE_URL` | Yes | Supabase project URL (`https://<ref>.supabase.co`) |
| `SUPABASE_ANON_KEY` | No | Supabase anon key (never used for unrestricted writes) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-side Supabase service role key (Vercel env only) |
| `RESEND_API_KEY` | Yes (for emails) | Resend API key for visitor confirmations + `growth@vibenova.in` alerts |
| `RESEND_FROM` | No | Verified sender (e.g. `VibeNova <growth@vibenova.in>`) |
| `FOUNDER_EMAIL` | No | Internal alert recipient (defaults to `growth@vibenova.in`) |
| `NOTION_API_KEY` | Optional | Notion internal integration secret (also accepts `NOTION_TOKEN`) |
| `NOTION_LEADS_DATABASE_ID` | Optional | Target Notion Leads database ID (also accepts `NOTION_DATABASE_ID`) |
| `VIBENOVA_WHATSAPP_NUMBER` | Yes (for audit WA) | WhatsApp digits with country code (e.g. `916363609485`) |
| `NOTIFY_WEBHOOK_URL` | Optional | Slack/Discord webhook URL for alerts |
| `TELEGRAM_BOT_TOKEN` | Optional | Telegram bot token for instant alerts |
| `TELEGRAM_CHAT_ID` | Optional | Telegram chat ID for instant alerts |

## Local Development

Run `npx vercel dev` (recommended to test `/api/audit-session`, `/api/audit-report`, `/api/audit-whatsapp`, and `/api/lead`) or `npx serve` for static preview.
