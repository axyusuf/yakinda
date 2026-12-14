import { z } from "zod";
import { getDb } from "@/lib/db";
import { authed, body, handler, HttpError, json } from "@/lib/http";
import { ownedLocation } from "@/lib/location-service";
import { checklistKeys } from "@/lib/profile-score";

export const PATCH = handler(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const u = await authed(req);
  const loc = await ownedLocation(u, (await ctx.params).id);
  const { key, done } = await body(req, z.object({ key: z.string().max(40), done: z.boolean() }));
  if (!checklistKeys(loc.listing).includes(key)) throw new HttpError(400, "Bilinmeyen madde");
  const checklist = { ...loc.checklist, [key]: done };
  await getDb().update("locations", loc.id, { checklist });
  return json({ checklist });
});
