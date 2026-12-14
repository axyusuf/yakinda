import { pageLocation } from "@/lib/page-data";
import { checklistKeys, profileScore } from "@/lib/profile-score";
import { ChecklistView } from "./checklist-view";

export default async function IyilestirmePage({ params }: PageProps<"/panel/konum/[id]/iyilestirme">) {
  const { id } = await params;
  const { loc } = await pageLocation(id);
  return (
    <ChecklistView locationId={loc.id} keys={checklistKeys(loc.listing)} initial={loc.checklist ?? {}} score={profileScore(loc.listing).score} />
  );
}
