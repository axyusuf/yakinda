import { after } from "next/server";
import { z } from "zod";
import { authed, body, handler, json } from "@/lib/http";
import { keywordText } from "@/lib/schemas";
import { ownedLocation, runLiveScan, startManualScan } from "@/lib/location-service";

export const POST = handler(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const u = await authed(req);
  const loc = await ownedLocation(u, (await ctx.params).id);
  const { keyword } = await body(req, z.object({ keyword: keywordText }));
  const scan = await startManualScan(u, loc, keyword);
  after(() => runLiveScan(scan.id));
  return json({ id: scan.id }, 202);
});
