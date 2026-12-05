import type { Env } from "../lib/env";

const DEFAULT_APP_URL = "https://venue-westgate.minit-tech.workers.dev";
const DEFAULT_LIFF_ID = "2011319331-rGMnJ2yD";

export type LineBroadcastResult =
  | { sent: true }
  | { sent: false; skipped: true; reason: string }
  | { sent: false; error: string };

export type LinePushResult = LineBroadcastResult;

function appBaseUrl(env: Env): string {
  return (env.PUBLIC_APP_URL ?? DEFAULT_APP_URL).replace(/\/$/, "");
}

function liffUrl(env: Env, path = ""): string {
  const liffId = env.LIFF_ID?.trim() || DEFAULT_LIFF_ID;
  const suffix = path ? (path.startsWith("/") ? path : `/${path}`) : "";
  return `https://liff.line.me/${liffId}${suffix}`;
}

function truncate(text: string, max: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1)}…`;
}

export function buildAnnouncementFlexMessage(
  title: string,
  body: string,
  env: Env,
): { type: "flex"; altText: string; contents: object } {
  const base = appBaseUrl(env);
  const safeTitle = truncate(title, 120);
  const safeBody = truncate(body, 500);

  return {
    type: "flex",
    altText: `📢 ประกาศ: ${safeTitle}`,
    contents: {
      type: "bubble",
      size: "mega",
      header: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "text",
            text: "📢 ประกาศนิติ",
            color: "#1DB446",
            size: "sm",
            weight: "bold",
          },
          {
            type: "text",
            text: safeTitle,
            weight: "bold",
            size: "lg",
            wrap: true,
            margin: "md",
          },
        ],
        paddingAll: "16px",
        backgroundColor: "#F0FAF0",
      },
      body: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "text",
            text: safeBody,
            size: "sm",
            color: "#333333",
            wrap: true,
          },
        ],
        paddingAll: "16px",
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#1DB446",
            height: "sm",
            action: {
              type: "uri",
              label: "เปิดดูในแอป",
              uri: `${base}/liff/announcements`,
            },
          },
        ],
        paddingAll: "12px",
      },
    },
  };
}

export function buildResidentApprovedFlexMessage(
  input: { residentName: string; houseNo: string },
  env: Env,
): { type: "flex"; altText: string; contents: object } {
  const residentName = truncate(input.residentName || "ลูกบ้าน", 80);
  const houseNo = truncate(input.houseNo || "-", 40);

  return {
    type: "flex",
    altText: `✅ อนุมัติแล้ว: บ้าน ${houseNo}`,
    contents: {
      type: "bubble",
      size: "mega",
      header: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "text",
            text: "✅ อนุมัติเรียบร้อย",
            color: "#FFFFFF",
            size: "sm",
            weight: "bold",
          },
          {
            type: "text",
            text: "ยินดีต้อนรับเข้าสู่ระบบลูกบ้าน",
            weight: "bold",
            size: "lg",
            color: "#FFFFFF",
            wrap: true,
            margin: "md",
          },
        ],
        paddingAll: "16px",
        backgroundColor: "#0B3A5B",
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "md",
        contents: [
          {
            type: "text",
            text: `คุณ${residentName} ได้รับการอนุมัติแล้ว`,
            size: "sm",
            color: "#333333",
            wrap: true,
            weight: "bold",
          },
          {
            type: "box",
            layout: "vertical",
            spacing: "sm",
            margin: "md",
            contents: [
              {
                type: "box",
                layout: "baseline",
                contents: [
                  {
                    type: "text",
                    text: "บ้านเลขที่",
                    size: "sm",
                    color: "#888888",
                    flex: 2,
                  },
                  {
                    type: "text",
                    text: houseNo,
                    size: "sm",
                    color: "#0B3A5B",
                    flex: 3,
                    weight: "bold",
                    wrap: true,
                  },
                ],
              },
              {
                type: "box",
                layout: "baseline",
                contents: [
                  {
                    type: "text",
                    text: "สถานะ",
                    size: "sm",
                    color: "#888888",
                    flex: 2,
                  },
                  {
                    type: "text",
                    text: "อนุมัติแล้ว",
                    size: "sm",
                    color: "#1DB446",
                    flex: 3,
                    weight: "bold",
                  },
                ],
              },
            ],
          },
          {
            type: "text",
            text: "ตอนนี้สามารถใช้งานจองพื้นที่ แจ้งซ่อม และดูกิจกรรมของบ้านได้แล้ว",
            size: "xs",
            color: "#666666",
            wrap: true,
            margin: "lg",
          },
        ],
        paddingAll: "16px",
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#F36C3D",
            height: "sm",
            action: {
              type: "uri",
              label: "เปิดเมนูลูกบ้าน",
              uri: liffUrl(env),
            },
          },
        ],
        paddingAll: "12px",
      },
    },
  };
}

async function postLineMessages(
  env: Env,
  endpoint: "broadcast" | "push",
  body: Record<string, unknown>,
  label: string,
): Promise<LineBroadcastResult> {
  const token = env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token) {
    return {
      sent: false,
      skipped: true,
      reason: "ยังไม่ได้ตั้ง LINE_CHANNEL_ACCESS_TOKEN",
    };
  }

  const res = await fetch(`https://api.line.me/v2/bot/message/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const json = (await res.json()) as { message?: string };
      if (json.message) detail = json.message;
    } catch {
      const text = await res.text();
      if (text) detail = text;
    }
    console.error(`LINE ${label} failed:`, res.status, detail);
    return { sent: false, error: detail };
  }

  return { sent: true };
}

export async function broadcastAnnouncement(
  env: Env,
  input: { title: string; body: string },
): Promise<LineBroadcastResult> {
  const message = buildAnnouncementFlexMessage(input.title, input.body, env);
  return postLineMessages(
    env,
    "broadcast",
    { messages: [message] },
    "broadcast",
  );
}

export async function notifyResidentApproved(
  env: Env,
  input: { lineUserId: string; residentName: string; houseNo: string },
): Promise<LinePushResult> {
  if (!input.lineUserId || input.lineUserId === "dev_resident") {
    return {
      sent: false,
      skipped: true,
      reason: "ไม่มี LINE user สำหรับส่งข้อความ",
    };
  }

  const message = buildResidentApprovedFlexMessage(input, env);
  return postLineMessages(
    env,
    "push",
    { to: input.lineUserId, messages: [message] },
    "resident-approved-push",
  );
}
