import { suggestKeywords } from "@/lib/ai";
import { authed, handler, json } from "@/lib/http";

export const GET = handler(async (req) => {
  await authed(req);
  const url = new URL(req.url);
  const category = url.searchParams.get("category");
  const city = url.searchParams.get("city") ?? "";
  return json({ items: suggestKeywords(category, city) });
});
