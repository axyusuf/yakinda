import { googleMapsUrl } from "@/lib/grid";
import { pageLocation } from "@/lib/page-data";
import { getDb } from "@/lib/db";
import { needsManualApproval } from "@/lib/ai";
import { ReviewsView } from "./reviews-view";

export default async function YorumlarPage({ params }: PageProps<"/panel/konum/[id]/yorumlar">) {
  const { id } = await params;
  const { loc } = await pageLocation(id);
  const items = await getDb().list("reviews", { location_id: loc.id }, { order: "published_at", desc: true });
  return (
    <ReviewsView
      locationId={loc.id}
      initial={{
        items: items.map((r) => ({ ...r, needs_attention: needsManualApproval(r.rating) })),
        syncing: Boolean(loc.reviews_task_id),
        synced_at: loc.reviews_synced_at,
        google_url: googleMapsUrl(loc),
      }}
    />
  );
}
