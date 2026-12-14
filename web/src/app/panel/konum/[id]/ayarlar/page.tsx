import { pageLocation } from "@/lib/page-data";
import { limitsFor } from "@/lib/plans";
import { SettingsView } from "./settings-view";

export default async function AyarlarPage({ params }: PageProps<"/panel/konum/[id]/ayarlar">) {
  const { id } = await params;
  const { u, loc } = await pageLocation(id);
  return <SettingsView loc={loc} maxGrid={limitsFor(u).maxGrid} />;
}
