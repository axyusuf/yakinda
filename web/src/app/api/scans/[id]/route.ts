import { userFromRequest } from "@/lib/auth-core";
import { handler, HttpError, json } from "@/lib/http";
import { scanWithPoints } from "@/lib/scan-service";
import { publicScanView } from "@/lib/views";

export const GET = handler(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const data = await scanWithPoints(id);
  if (!data) throw new HttpError(404, "Tarama bulunamadı");
  if (!data.scan.is_public) {
    const u = await userFromRequest(req);
    if (!u || u.id !== data.scan.user_id) throw new HttpError(404, "Tarama bulunamadı");
  }
  return json(publicScanView(data.scan, data.points));
});
