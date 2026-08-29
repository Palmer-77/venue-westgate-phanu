# LINE Setup — Venue Westgate

## 1. LINE Official Account

สร้าง LINE OA สำหรับ Venue Westgate

## 2. LIFF App

1. LINE Developers Console → LIFF → Add
2. Endpoint URL: `https://<your-domain>/liff`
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

ใช้ asset `Venue_Westgate_LINE_RichMenu.png` ที่มี 6 ช่อง:

| ช่อง | LIFF URI |
|------|----------|
| งบการเงิน | `https://<domain>/liff/finance` |
| ชำระค่าส่วนกลาง | `https://<domain>/liff/payment` |
| ประกาศ | `https://<domain>/liff/announcements` |
| แจ้งซ่อม | `https://<domain>/liff/repairs` |
| จองพื้นที่ | `https://<domain>/liff/booking` |
| ติดต่อนิติ | `https://<domain>/liff/contact` |

สร้าง/อัปเดตผ่าน API (ต้องมี `LINE_CHANNEL_ACCESS_TOKEN` ใน `.dev.vars`):

```bash
./scripts/setup-richmenu.sh
```

## 5. Deploy checklist

- [ ] `wrangler secret put SESSION_SECRET`
- [ ] `wrangler secret put LINE_CHANNEL_ID`
- [ ] `wrangler secret put LINE_CHANNEL_ACCESS_TOKEN`
- [ ] D1 migrations applied on remote
- [ ] Seed super_admin user
- [ ] LIFF endpoint HTTPS ตรงกับที่ลงทะเบียน
