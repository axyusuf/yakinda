import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { limitsFor } from "@/lib/plans";
import { getDict } from "@/lib/i18n/server";
import { Wizard } from "./wizard";

export default async function YeniKonumPage() {
  const [u, d] = await Promise.all([requireUser(), getDict()]);
  const lim = limitsFor(u);
  const count = await getDb().count("locations", { user_id: u.id });
  if (count >= lim.locations) redirect("/panel");
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">{d.panel.wizardTitle}</h1>
      <Wizard maxKeywords={lim.keywordsPerLocation} />
    </div>
  );
}
