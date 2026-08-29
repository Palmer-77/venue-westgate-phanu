export type SessionPayload = {
  sub: string;
  username: string;
  name: string;
  role: string;
  sessionType: "cms" | "liff";
  exp: number;
};

const CMS_COOKIE = "vwg_session";
const LIFF_COOKIE = "vwg_liff_session";
const MAX_AGE_SEC = 60 * 60 * 24 * 30;

function b64url(data: ArrayBuffer | Uint8Array | string): string {
  const bytes =
    typeof data === "string"
      ? new TextEncoder().encode(data)
      : data instanceof Uint8Array
        ? data
        : new Uint8Array(data);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string): Uint8Array {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function signSession(
  payload: SessionPayload,
  secret: string,
): Promise<string> {
  const body = b64url(JSON.stringify(payload));
  const key = await hmacKey(secret);
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(body),
  );
  return `${body}.${b64url(sig)}`;
}

export async function verifySession(
  token: string,
  secret: string,
): Promise<SessionPayload | null> {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const key = await hmacKey(secret);
  const ok = await crypto.subtle.verify(
    "HMAC",
    key,
    fromB64url(sig),
    new TextEncoder().encode(body),
  );
  if (!ok) return null;
  try {
    const json = new TextDecoder().decode(fromB64url(body));
    const payload = JSON.parse(json) as SessionPayload;
    if (!payload.sub || !payload.exp) return null;
    if (payload.exp * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function createCmsSessionPayload(user: {
  id: string;
  username: string;
  name: string;
  role: string;
}): SessionPayload {
  return {
    sub: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    sessionType: "cms",
    exp: Math.floor(Date.now() / 1000) + MAX_AGE_SEC,
  };
}

export function createLiffSessionPayload(user: {
  lineUserId: string;
  displayName: string;
}): SessionPayload {
  return {
    sub: user.lineUserId,
    username: user.lineUserId,
    name: user.displayName,
    role: "resident",
    sessionType: "liff",
    exp: Math.floor(Date.now() / 1000) + MAX_AGE_SEC,
  };
}

export function sessionCookieHeader(
  token: string,
  sessionType: "cms" | "liff",
  clear = false,
): string {
  const name = sessionType === "cms" ? CMS_COOKIE : LIFF_COOKIE;
  const secure = "; Secure";
  if (clear) {
    return `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
  }
  return `${name}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE_SEC}${secure}`;
}

export function readCookie(
  header: string | undefined,
  sessionType: "cms" | "liff" = "cms",
): string | null {
  const name = sessionType === "cms" ? CMS_COOKIE : LIFF_COOKIE;
  if (!header) return null;
  const parts = header.split(";").map((p) => p.trim());
  for (const p of parts) {
    const i = p.indexOf("=");
    if (i === -1) continue;
    if (p.slice(0, i) === name) return p.slice(i + 1);
  }
  return null;
}

export { CMS_COOKIE, LIFF_COOKIE, MAX_AGE_SEC };
