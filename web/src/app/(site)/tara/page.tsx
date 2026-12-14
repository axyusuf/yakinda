import type { Metadata } from "next";
import { getDict } from "@/lib/i18n/server";
import { ScanForm } from "./scan-form";

export const metadata: Metadata = { title: "Ücretsiz harita taraması" };

export default async function TaraPage() {
  const d = await getDict();
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">{d.scan.title}</h1>
      <p className="mt-2 text-muted">{d.scan.sub}</p>
      <div className="mt-8">
        <ScanForm />
      </div>
    </div>
  );
}
