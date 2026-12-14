import "server-only";
import { notFound } from "next/navigation";
import { requireUser } from "./auth";
import { getDb } from "./db";

/** Panel sayfaları için: oturum + sahiplik kontrolüyle konum. */
export async function pageLocation(id: string) {
  const u = await requireUser();
  const loc = await getDb().get("locations", id);
  if (!loc || loc.user_id !== u.id) notFound();
  return { u, loc };
}
