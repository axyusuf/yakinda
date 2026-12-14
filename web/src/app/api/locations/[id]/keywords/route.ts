import { z } from "zod";
import { authed, body, handler, json } from "@/lib/http";
import { keywordText } from "@/lib/schemas";
import { addKeyword, ownedLocation } from "@/lib/location-service";

export const POST = handler(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const u = await authed(req);
  const loc = await ownedLocation(u, (await ctx.params).id);
  const { text } = await body(req, z.object({ text: keywordText }));
  return json({ keyword: await addKeyword(u, loc, text) }, 201);
});
