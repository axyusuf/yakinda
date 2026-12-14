import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { scanWithPoints } from "@/lib/scan-service";
import { publicScanView } from "@/lib/views";
import { currentUser } from "@/lib/auth";
import { ScanReport } from "@/components/scan-report";

export const metadata: Metadata = { title: "Harita raporu", robots: { index: false } };

export default async function RaporPage({ params }: PageProps<"/rapor/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await scanWithPoints(id);
  if (!data) notFound();
  if (!data.scan.is_public) {
    const u = await currentUser();
    if (!u || u.id !== data.scan.user_id) notFound();
  }
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <ScanReport initial={publicScanView(data.scan, data.points)} publicMode={data.scan.is_public} />
    </div>
  );
}
