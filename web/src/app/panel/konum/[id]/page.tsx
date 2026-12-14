import { pageLocation } from "@/lib/page-data";
import { locationOverview } from "@/lib/location-service";
import { limitsFor } from "@/lib/plans";
import { RankingView } from "./ranking-view";

export default async function RankingPage({ params }: PageProps<"/panel/konum/[id]">) {
  const { id } = await params;
  const { u, loc } = await pageLocation(id);
  const overview = await locationOverview(loc);
  const lim = limitsFor(u);
  return <RankingView locationId={loc.id} overview={JSON.parse(JSON.stringify(overview))} maxKeywords={lim.keywordsPerLocation} />;
}
