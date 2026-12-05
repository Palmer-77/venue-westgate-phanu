# LINE Setup — Niti Venue Westgate

## 1. LINE Official Account

สร้าง LINE OA สำหรับ Niti Venue Westgate

## 2. LIFF App

1. LINE Developers Console → LIFF → Add
2. Endpoint URL: `https://venue-westgate.minit-tech.workers.dev/liff`
3. Scope: `profile`, `openid`
4. Size: Full

คัดลอก LIFF ID → `apps/web/.env.local`:

```
VITE_LIFF_ID=1234567890-abcdefgh
```

## 3. Messaging API Channel

- Channel ID → `LINE_CHANNEL_ID` ใน wrangler secrets
- Channel access token (Issue) → `LINE_CHANNEL_ACCESS_TOKEN` ใน wrangler secrets
- ใช้ broadcast Flex ประกาศเมื่อ CMS กด "เผยแพร่ + ส่ง LINE"

```bash
wrangler secret put LINE_CHANNEL_ACCESS_TOKEN
```

## 4. Rich Menu (2500×1686)

ทุกปุ่มต้องเป็น URI action แบบ **LIFF URL** (`https://liff.line.me/{LIFF_ID}/...`) ไม่ใช่ URL โดเมนเว็บตรง ๆ และไม่ใช้ message action

เหตุผล: `https://venue-westgate.minit-tech.workers.dev/liff/...` เปิดใน in-app browser ของ LINE แต่ `https://liff.line.me/{LIFF_ID}/...` เปิดใน LIFF browser ทำให้ `liff.init()` / login ทำงานครบ

| ช่อง | LIFF URL |
|------|----------|
| งบการเงิน | `https://liff.line.me/{LIFF_ID}/finance` |
| เมนูหลัก | `https://liff.line.me/{LIFF_ID}` |
| ประกาศข่าวสาร | `https://liff.line.me/{LIFF_ID}/announcements` |
| แจ้งซ่อม / ปัญหา | `https://liff.line.me/{LIFF_ID}/repairs` |
| จองพื้นที่ส่วนกลาง | `https://liff.line.me/{LIFF_ID}/booking` |
| ติดต่อนิติ | `https://liff.line.me/{LIFF_ID}/contact` |

Endpoint URL ของ LIFF app ยังคงเป็น `https://venue-westgate.minit-tech.workers.dev/liff` — path หลัง LIFF ID จะต่อท้าย endpoint นี้

ไฟล์ `docs/assets/richmenu-areas.json` เก็บ LIFF deep link ครบ 6 ช่องแล้ว สคริปต์จะบังคับรูปแบบ `liff.line.me` ก่อนส่งเมนูให้ LINE API ต้องมี `LINE_CHANNEL_ACCESS_TOKEN` ใน `apps/worker/.dev.vars` และควรมี `VITE_LIFF_ID` ใน `apps/web/.env.local`:

```bash
./scripts/setup-richmenu.sh
```

## 5. Deploy checklist

- [ ] `wrangler secret put SESSION_SECRET`
- [ ] `wrangler secret put LINE_CHANNEL_ID`
- [ ] `wrangler secret put LINE_CHANNEL_ACCESS_TOKEN`
- [ ] ตั้ง `VITE_LIFF_ID` ใน `apps/web/.env.local` ให้ตรงกับ LIFF app ใน LINE Developers
- [ ] D1 migrations applied on remote
- [ ] Seed super_admin user
- [ ] LIFF endpoint HTTPS ตรงกับที่ลงทะเบียน
