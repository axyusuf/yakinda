import { authed, body, handler, json } from "@/lib/http";
import { patchLocationSchema } from "@/lib/schemas";
import { deleteLocation, locationOverview, ownedLocation, updateLocation } from "@/lib/location-service";
import { checklistKeys, profileScore } from "@/lib/profile-score";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (req, ctx: Ctx) => {
  const u = await authed(req);
  const loc = await ownedLocation(u, (await ctx.params).id);
  const overview = await locationOverview(loc);
  return json({ location: loc, ...overview, profile: profileScore(loc.listing), checklist: checklistKeys(loc.listing) });
});

export const PATCH = handler(async (req, ctx: Ctx) => {
  const u = await authed(req);
  const loc = await ownedLocation(u, (await ctx.params).id);
  const b = await body(req, patchLocationSchema);
  return json({ location: await updateLocation(u, loc, b) });
});

export const DELETE = handler(async (req, ctx: Ctx) => {
  const u = await authed(req);
  const loc = await ownedLocation(u, (await ctx.params).id);
  await deleteLocation(loc);
  return json({ ok: true });
});
