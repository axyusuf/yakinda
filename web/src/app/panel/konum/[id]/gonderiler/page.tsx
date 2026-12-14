import { pageLocation } from "@/lib/page-data";
import { getDb } from "@/lib/db";
import { thisMonth } from "@/lib/budget";
import { PostsView } from "./posts-view";

export default async function GonderilerPage({ params }: PageProps<"/panel/konum/[id]/gonderiler">) {
  const { id } = await params;
  const { loc } = await pageLocation(id);
  const month = thisMonth();
  const items = await getDb().list("posts", { location_id: loc.id, month }, { order: "scheduled_for" });
  return <PostsView locationId={loc.id} initialMonth={month} initial={items} />;
}
