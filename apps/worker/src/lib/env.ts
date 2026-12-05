export type Env = {
  DB: D1Database;
  ASSETS: Fetcher;
  FINANCE_PDFS: R2Bucket;
  SESSION_SECRET: string;
  LINE_CHANNEL_ID?: string;
  LINE_CHANNEL_ACCESS_TOKEN?: string;
  PUBLIC_APP_URL?: string;
  LIFF_ID?: string;
};

export type Variables = {
  userId: string;
  userName: string;
  userRole: string;
  sessionType: "cms" | "liff";
  lineUserId?: string;
  lineDisplayName?: string;
};

export class AppError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function newId(prefix: string): string {
  const rand = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  return `${prefix}_${rand}`;
}

export function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
