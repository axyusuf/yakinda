import { ZodError, type ZodType } from "zod";
import { userFromRequest } from "./auth-core";
import { BudgetError, LimitError } from "./budget";
import type { User } from "./types";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export async function body<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "Geçersiz JSON");
  }
  return schema.parse(raw);
}

export async function authed(req: Request): Promise<User> {
  const u = await userFromRequest(req);
  if (!u) throw new HttpError(401, "Oturum gerekli");
  return u;
}

export function clientIp(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "0.0.0.0"
  );
}

/** Route handler sarmalayıcı: hataları tutarlı JSON'a çevirir. */
export function handler<Ctx = unknown>(fn: (req: Request, ctx: Ctx) => Promise<Response>) {
  return async (req: Request, ctx: Ctx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      if (e instanceof ZodError) return json({ error: "Geçersiz istek", issues: e.issues.map((i) => i.message) }, 400);
      if (e instanceof BudgetError) return json({ error: "Servis şu an yoğun, lütfen daha sonra tekrar deneyin." }, 503);
      if (e instanceof LimitError) return json({ error: e.message }, 429);
      console.error("[api]", e);
      return json({ error: "Sunucu hatası" }, 500);
    }
  };
}
