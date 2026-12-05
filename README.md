# Venue Westgate — LINE LIFF + CMS

Monorepo สำหรับหมู่บ้าน Venue Westgate (tech stack อิงจาก `krua-pathan-too`)

## โครงสร้าง

- `apps/web` — React 19 + Vite + LIFF (`/liff/*`) + CMS (`/cms/*`)
- `apps/worker` — Cloudflare Workers + Hono + D1
- `packages/shared` — types, roles, permissions

## เริ่มต้น (local)

```bash
cd venue-westgate
pnpm install
pnpm --filter @vwg/shared build
pnpm setup:local
```

Terminal 1 — API + static:

```bash
pnpm dev:api
# wrangler dev ที่ http://127.0.0.1:8787
```

Terminal 2 — Web dev (proxy /api):

```bash
pnpm dev:web
# http://localhost:5175
```

## LIFF

- URL: http://localhost:5175/liff
- ตั้ง `VITE_LIFF_ID` ใน `apps/web/.env.local`
- ตั้ง `LINE_CHANNEL_ID` + `SESSION_SECRET` ใน `apps/worker/.dev.vars`

เมื่อไม่มี LINE config — แจ้งซ่อม/จองใช้ dev mode ได้

## เอกสารงบการเงิน

1. CMS → งบการเงิน → อัปโหลด PDF
2. ไฟล์เก็บใน R2 bucket `venue-westgate-finance-pdfs`
3. ลูกบ้านเปิด Rich Menu → งบการเงิน เพื่อเลือกและ preview PDF ใน LIFF

## Deploy

```bash
pnpm deploy
```

ดู `docs/LINE_SETUP.md` สำหรับ Rich Menu + LIFF endpoint
