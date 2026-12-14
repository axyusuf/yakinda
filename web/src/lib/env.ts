import "server-only";

function num(v: string | undefined, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Tüm sunucu ayarları tek yerde. Boş anahtar = o servis "demo" modunda çalışır. */
export const env = {
  appUrl: process.env.APP_URL || "http://localhost:3900",
  supabaseUrl: process.env.SUPABASE_URL || "",
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  dataforseoLogin: process.env.DATAFORSEO_LOGIN || "",
  dataforseoPassword: process.env.DATAFORSEO_PASSWORD || "",
  openrouterKey: process.env.OPENROUTER_API_KEY || "",
  openrouterModels: (
    process.env.OPENROUTER_MODELS ||
    "qwen/qwen3-next-80b-a3b-instruct:free,google/gemma-4-31b-it:free,meta-llama/llama-3.3-70b-instruct:free"
  )
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  sessionSecret: process.env.SESSION_SECRET || "dev-only-secret-change-me",
  workerSecret: process.env.WORKER_SECRET || "",
  adminEmails: (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
  turnstileSecret: process.env.TURNSTILE_SECRET_KEY || "",
  resendKey: process.env.RESEND_API_KEY || "",
  mailFrom: process.env.MAIL_FROM || "Yakında <bildirim@example.com>",
  maxMonthlyApiUsd: num(process.env.MAX_MONTHLY_API_USD, 20),
  freeScanDailyCap: num(process.env.FREE_SCAN_DAILY_CAP, 50),
  freeScanPerIpDaily: num(process.env.FREE_SCAN_PER_IP_DAILY, 3),
  searchPerIpDaily: num(process.env.SEARCH_PER_IP_DAILY, 15),
  trialDays: num(process.env.TRIAL_DAYS, 14),
};

export const isProd = process.env.NODE_ENV === "production";

export function modes() {
  return {
    db: env.supabaseUrl && env.supabaseServiceKey ? "supabase" : "file",
    maps: env.dataforseoLogin && env.dataforseoPassword ? "dataforseo" : "mock",
    ai: env.openrouterKey ? "openrouter" : "template",
    mail: env.resendKey ? "resend" : "outbox",
  } as const;
}
