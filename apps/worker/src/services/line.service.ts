import type { Env } from "../lib/env";

const DEFAULT_APP_URL = "https://venue-westgate.porndittha77.workers.dev";

export type LineBroadcastResult =
  | { sent: true }
  | { sent: false; skipped: true; reason: string }
  | { sent: false; error: string };

function appBaseUrl(env: Env): string {
  return (env.PUBLIC_APP_URL ?? DEFAULT_APP_URL).replace(/\/$/, "");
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

export async function broadcastAnnouncement(
  env: Env,
  input: { title: string; body: string },
): Promise<LineBroadcastResult> {
  const token = env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token) {
    return {
      sent: false,
      skipped: true,
      reason: "ยังไม่ได้ตั้ง LINE_CHANNEL_ACCESS_TOKEN",
    };
  }

  const message = buildAnnouncementFlexMessage(input.title, input.body, env);
  const res = await fetch("https://api.line.me/v2/bot/message/broadcast", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ messages: [message] }),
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
    console.error("LINE broadcast failed:", res.status, detail);
    return { sent: false, error: detail };
  }

  return { sent: true };
}
