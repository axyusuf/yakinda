import { authed, handler, json } from "@/lib/http";
import { ownedReview, regenerateReply } from "@/lib/location-service";

export const POST = handler(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const u = await authed(req);
  const r = await ownedReview(u, (await ctx.params).id);
  return json({ review: await regenerateReply(r) });
});
