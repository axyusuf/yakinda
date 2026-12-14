import { modes } from "@/lib/env";

export async function GET() {
  return Response.json({ ok: true, modes: modes() }, { headers: { "Cache-Control": "no-store" } });
}
