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

## Demo login (CMS)

- URL: http://localhost:5175/cms/login
- `admin` / `1234` (Super Admin)
- `finance` / `1234` (Finance Officer)

## LIFF

- URL: http://localhost:5175/liff
- ตั้ง `VITE_LIFF_ID` ใน `apps/web/.env.local`
- ตั้ง `LINE_CHANNEL_ID` + `SESSION_SECRET` ใน `apps/worker/.dev.vars`

เมื่อไม่มี LINE config — แจ้งซ่อม/จองใช้ dev mode ได้

## Import งบการเงิน

1. CMS → งบการเงิน → Upload Excel
2. Preview → บันทึก Draft → Publish
3. LIFF แสดงข้อมูลจาก `/api/public/finance`

ไฟล์อ้างอิง: `ค่าใช้จ่าย Venue Westgate - นิติบุคคล รวม Forecast 70.xlsx`

## Deploy

```bash
pnpm deploy
```

ดู `docs/LINE_SETUP.md` สำหรับ Rich Menu + LIFF endpoint
