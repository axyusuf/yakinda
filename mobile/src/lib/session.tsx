import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { apiRequest, ApiError, normalizeBaseUrl } from "./api";
import { getItem, setItem } from "./storage";
import type { User } from "./types";

const TOKEN_KEY = "yakinda_token";
const SERVER_KEY = "yakinda_server";
export const DEFAULT_SERVER = normalizeBaseUrl(process.env.EXPO_PUBLIC_API_URL ?? "") ?? "http://localhost:3900";

interface Session {
  ready: boolean;
  server: string;
  user: User | null;
  setServer: (url: string) => Promise<string>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  /** Oturumlu istek; 401 gelirse oturumu kapatır. */
  api: <T>(path: string, init?: RequestInit & { json?: unknown }) => Promise<T>;
}

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [server, setServerState] = useState(DEFAULT_SERVER);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const clear = useCallback(async () => {
    setToken(null);
    setUser(null);
    await setItem(TOKEN_KEY, null);
  }, []);

  // Açılışta kayıtlı sunucu + token ile kullanıcıyı doğrula.
  useEffect(() => {
    let alive = true;
    (async () => {
      const savedServer = (await getItem(SERVER_KEY)) ?? DEFAULT_SERVER;
      const savedToken = await getItem(TOKEN_KEY);
      if (!alive) return;
      setServerState(savedServer);
      if (savedToken) {
        try {
          const r = await apiRequest<{ user: User }>("/api/me", {}, { baseUrl: savedServer, token: savedToken, timeoutMs: 10_000 });
          if (!alive) return;
          setToken(savedToken);
          setUser(r.user);
        } catch (e) {
          // Yalnızca geçersiz oturumda token silinir; ağ hatasında kullanıcı giriş ekranına düşer ama token kalır.
          if (e instanceof ApiError && e.status === 401) await setItem(TOKEN_KEY, null);
        }
      }
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const api = useCallback(
    async <T,>(path: string, init: RequestInit & { json?: unknown } = {}) => {
      try {
        return await apiRequest<T>(path, init, { baseUrl: server, token });
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) await clear();
        throw e;
      }
    },
    [server, token, clear],
  );

  const finishAuth = useCallback(async (r: { user: User; token: string }) => {
    await setItem(TOKEN_KEY, r.token);
    setToken(r.token);
    setUser(r.user);
  }, []);

  const value = useMemo<Session>(
    () => ({
      ready,
      server,
      user,
      api,
      async setServer(raw) {
        const url = normalizeBaseUrl(raw);
        if (!url) throw new Error("Geçerli bir adres yazın (ör. https://yakinda.app)");
        await setItem(SERVER_KEY, url);
        setServerState(url);
        return url;
      },
      async login(email, password) {
        const r = await apiRequest<{ user: User; token: string }>(
          "/api/auth/login",
          { method: "POST", json: { email, password, client: "mobile" } },
          { baseUrl: server },
        );
        await finishAuth(r);
      },
      async register(name, email, password) {
        const r = await apiRequest<{ user: User; token: string }>(
          "/api/auth/register",
          { method: "POST", json: { name, email, password, client: "mobile" } },
          { baseUrl: server },
        );
        await finishAuth(r);
      },
      async logout() {
        try {
          await apiRequest("/api/auth/logout", { method: "POST" }, { baseUrl: server, token, timeoutMs: 8000 });
        } catch {
          // sunucuya ulaşılamasa da yerel oturum kapanır
        }
        await clear();
      },
      async refreshUser() {
        const r = await api<{ user: User }>("/api/me");
        setUser(r.user);
      },
    }),
    [ready, server, user, api, token, clear, finishAuth],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const s = useContext(Ctx);
  if (!s) throw new Error("useSession, SessionProvider içinde kullanılmalı");
  return s;
}
