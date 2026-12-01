# VibeNova Main Site

Static marketing site + unified lead capture serverless endpoint (`/api/lead` and `/api/audit`) ready for Vercel.

## Environment Variables (Vercel Project Settings)

| Variable | Required | Description |
| :--- | :--- | :--- |
| `NOTION_TOKEN` | Yes | Notion internal integration secret |
| `NOTION_DATABASE_ID` | Yes | Target Notion Leads database ID |
| `NOTIFY_WEBHOOK_URL` | No | Slack/Discord/webhook URL for instant founder alerts |
| `TELEGRAM_BOT_TOKEN` | No | Telegram bot token for instant founder alerts |
| `TELEGRAM_CHAT_ID` | No | Telegram chat ID for instant founder alerts |
| `RESEND_API_KEY` | No | Resend API key for founder email alerts + visitor auto-reply |
| `RESEND_FROM` | No | Verified sender (e.g. `VibeNova <growth@vibenova.in>`) |
| `FOUNDER_EMAIL` | No | Recipient email for alerts (defaults to `growth@vibenova.in`) |

## Local Development

Run `npx vercel dev` (recommended to test `/api/lead` and `/api/audit`) or `npx serve` for static preview.
