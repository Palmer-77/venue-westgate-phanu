import liff from "@line/liff";

const LIFF_ID = import.meta.env.VITE_LIFF_ID as string | undefined;

export async function initLiff(): Promise<boolean> {
  if (!LIFF_ID) return false;
  await liff.init({ liffId: LIFF_ID });
  if (!liff.isLoggedIn()) {
    liff.login();
    return false;
  }
  return true;
}

export function getLiffIdToken(): string | null {
  return liff.getIDToken();
}

export async function getLiffProfile(): Promise<{
  userId: string;
  displayName: string;
  pictureUrl?: string;
}> {
  return liff.getProfile();
}

export function isInLiffClient(): boolean {
  try {
    return liff.isInClient();
  } catch {
    return false;
  }
}

export function isLiffConfigured(): boolean {
  return !!LIFF_ID;
}
