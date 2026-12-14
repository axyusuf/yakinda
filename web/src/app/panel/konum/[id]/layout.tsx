import { notFound } from "next/navigation";
import { currentUser, requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { LocationTabs } from "./tabs";
import type { Metadata } from "next";

export async function generateMetadata({ params }: LayoutProps<"/panel/konum/[id]">): Promise<Metadata> {
  const { id } = await params;
  const [u, loc] = await Promise.all([currentUser(), getDb().get("locations", id)]);
  // Başkasının konum adı 404 sayfasının başlığına bile sızmasın.
  return { title: loc && u && loc.user_id === u.id ? loc.name : "Panel" };
}

export default async function LocationLayout({ children, params }: LayoutProps<"/panel/konum/[id]">) {
  const { id } = await params;
  const u = await requireUser();
  const loc = await getDb().get("locations", id);
  if (!loc || loc.user_id !== u.id) notFound();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{loc.name}</h1>
        <p className="text-sm text-muted">{[loc.category, loc.address, loc.city].filter(Boolean).join(" · ")}</p>
      </div>
      <LocationTabs id={loc.id} />
      {children}
    </div>
  );
}
