import { timingSafeEqual } from "node:crypto";
import { handler, HttpError, json } from "@/lib/http";
import { workerTick } from "@/lib/worker";

export const maxDuration = 60;

function authorized(req: Request): boolean {
  const secret = process.env.WORKER_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production"; // yerelde gizli anahtarsız çalışır
  const got = req.headers.get("x-worker-secret") ?? req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const a = Buffer.from(got);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function run(req: Request) {
  if (!authorized(req)) throw new HttpError(401, "Yetkisiz");
  return json(await workerTick());
}

// pg_net POST atar; Vercel Cron GET atar (Authorization: Bearer <CRON_SECRET>).
export const POST = handler(run);
export const GET = handler(run);
