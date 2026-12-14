/**
 * Web API istemcisi. Oturum Bearer token ile taşınır (web çerezi kullanılmaz).
 * fetcher enjekte edilebilir: testler ağ olmadan çalışır.
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export interface ApiOptions {
  baseUrl: string;
  token?: string | null;
  fetcher?: typeof fetch;
  timeoutMs?: number;
}

/** "yakinda.app/" → "https://yakinda.app"; boşsa null. */
export function normalizeBaseUrl(raw: string): string | null {
  let s = raw.trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  try {
    const u = new URL(s);
    return `${u.protocol}//${u.host}`;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(path: string, init: RequestInit & { json?: unknown } = {}, opts: ApiOptions): Promise<T> {
  const f = opts.fetcher ?? fetch;
  const headers: Record<string, string> = { accept: "application/json" };
  if (opts.token) headers.authorization = `Bearer ${opts.token}`;
  let body = init.body;
  if (init.json !== undefined) {
    headers["content-type"] = "application/json";
    body = JSON.stringify(init.json);
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 30_000);
  let res: Response;
  try {
    res = await f(`${opts.baseUrl}${path}`, { ...init, body, headers: { ...headers, ...(init.headers as Record<string, string>) }, signal: ctrl.signal });
  } catch (e) {
    const aborted = (e as Error).name === "AbortError";
    throw new ApiError(0, aborted ? "Sunucu yanıt vermedi. Bağlantınızı kontrol edin." : "Sunucuya ulaşılamadı. Sunucu adresini ve internetinizi kontrol edin.");
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // JSON olmayan yanıt (ör. yanlış adres → HTML sayfa)
  }
  if (!res.ok) {
    const msg = (data as { error?: string } | null)?.error ?? (res.status === 401 ? "Oturum süresi doldu, tekrar giriş yapın." : `İstek başarısız (${res.status})`);
    throw new ApiError(res.status, msg);
  }
  if (data === null && text) throw new ApiError(res.status, "Sunucu beklenmeyen bir yanıt verdi. Sunucu adresi doğru mu?");
  return data as T;
}
