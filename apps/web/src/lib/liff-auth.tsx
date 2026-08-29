import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { LiffUserDto } from "@vwg/shared";
import { api } from "./api";
import { getLiffIdToken, initLiff, isLiffConfigured } from "./liff";

type LiffAuthState = {
  user: LiffUserDto | null;
  loading: boolean;
  configured: boolean;
  refresh: () => Promise<void>;
};

const LiffAuthContext = createContext<LiffAuthState | null>(null);

export function LiffAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<LiffUserDto | null>(null);
  const [loading, setLoading] = useState(true);
  const configured = isLiffConfigured();

  const refresh = useCallback(async () => {
    if (!configured) {
      setLoading(false);
      return;
    }
    try {
      const ready = await initLiff();
      if (!ready) return;
      const idToken = getLiffIdToken();
      if (!idToken) {
        setUser(null);
        return;
      }
      const res = await api.post<{ user: LiffUserDto }>("/auth/liff", {
        idToken,
      });
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [configured]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({ user, loading, configured, refresh }),
    [user, loading, configured, refresh],
  );

  return (
    <LiffAuthContext.Provider value={value}>{children}</LiffAuthContext.Provider>
  );
}

export function useLiffAuth() {
  const ctx = useContext(LiffAuthContext);
  if (!ctx) throw new Error("useLiffAuth outside provider");
  return ctx;
}
