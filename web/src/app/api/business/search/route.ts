import { findCity } from "@/lib/cities";
import { getMaps } from "@/lib/providers";
import { assertBudget, COST, hashKey, rateLimit, recordUsage } from "@/lib/budget";
import { userFromRequest } from "@/lib/auth-core";
import { clientIp, handler, HttpError, json } from "@/lib/http";

/** İşletme arama: ücretsiz taramada ve konum ekleme sihirbazında kullanılır. */
export const GET = handler(async (req) => {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  const city = findCity(url.searchParams.get("city") ?? "");
  if (q.length < 2) throw new HttpError(400, "En az 2 karakter yazın");
  if (!city) throw new HttpError(400, "Şehir seçin");
  const user = await userFromRequest(req);
  const per = Number(process.env.SEARCH_PER_IP_DAILY) || 15;
  await rateLimit("search", user ? `u:${user.id}` : hashKey(clientIp(req)), user ? per * 4 : per);
  const maps = getMaps();
  if (maps.name !== "mock") await assertBudget(COST.liveSerp);
  const r = await maps.search(`${q} ${city.name}`, city.lat, city.lng);
  await recordUsage("search", 1, r.costUsd, user?.id ?? null);
  return json({ items: r.items.slice(0, 8), demo: maps.name === "mock" });
});
