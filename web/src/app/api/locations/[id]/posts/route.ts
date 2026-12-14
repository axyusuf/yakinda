import { z } from "zod";
import { getDb } from "@/lib/db";
import { authed, body, handler, json } from "@/lib/http";
import { monthSchema } from "@/lib/schemas";
import { generatePosts, ownedLocation } from "@/lib/location-service";
import { thisMonth } from "@/lib/budget";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (req, ctx: Ctx) => {
  const u = await authed(req);
  const loc = await ownedLocation(u, (await ctx.params).id);
  const month = monthSchema.catch(thisMonth()).parse(new URL(req.url).searchParams.get("month") ?? thisMonth());
  const items = await getDb().list("posts", { location_id: loc.id, month }, { order: "scheduled_for" });
  return json({ month, items });
});

export const POST = handler(async (req, ctx: Ctx) => {
  const u = await authed(req);
  const loc = await ownedLocation(u, (await ctx.params).id);
  const { month } = await body(req, z.object({ month: monthSchema }));
  await generatePosts(loc, month);
  const items = await getDb().list("posts", { location_id: loc.id, month }, { order: "scheduled_for" });
  return json({ month, items }, 201);
});
