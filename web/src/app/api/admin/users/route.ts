import { getDb } from "@/lib/db";
import { isAdmin, publicUser } from "@/lib/auth-core";
import { authed, handler, HttpError, json } from "@/lib/http";
import { maxMonthlyUsd, monthSpend } from "@/lib/budget";
import { modes } from "@/lib/env";

export const GET = handler(async (req) => {
  const u = await authed(req);
  if (!isAdmin(u)) throw new HttpError(403, "Yetkisiz");
  const db = getDb();
  const users = await db.list("users", undefined, { order: "created_at", desc: true });
  const leads = (await db.list("scans", { is_public: true }, { order: "created_at", desc: true, limit: 100 })).map((s) => ({
    id: s.id,
    business: s.target.title,
    keyword: s.keyword,
    email: s.lead_email,
    avg_rank: s.avg_rank,
    created_at: s.created_at,
  }));
  return json({
    users: users.map(publicUser),
    leads,
    spend: await monthSpend(),
    cap: maxMonthlyUsd(),
    modes: modes(),
  });
});
