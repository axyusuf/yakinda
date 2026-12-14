/**
 * Faz 1 maliyet ölçümü (gerçek para, ~$0.60): `npm run olcum`
 * Her hedef şehirde kelimenin ilk işletmesini bulur ve 3 kelime × 7×7 anlık tarama yapar.
 * Çıktı: gerçek maliyet, süre, görünürlük. Sonucu fiyatlandırmada kullanın; birkaç noktayı Google Haritalar'da elle karşılaştırın.
 * Hedefleri değiştirmek için: OLCUM_TARGETS='[{"city":"Siirt","q":"kuaför","keywords":["kuaför","berber","saç kesimi"]}]'
 */
import { describe, expect, it } from "vitest";
import { JsonDb, setDbForTests } from "@/lib/db";
import { getMaps, setMapsForTests } from "@/lib/providers";
import { createDataForSeo } from "@/lib/providers/dataforseo";
import { createScan, runLiveScan } from "@/lib/scan-service";
import { findCity } from "@/lib/cities";

interface Target {
  city: string;
  q: string;
  keywords: string[];
}

const TARGETS: Target[] = process.env.OLCUM_TARGETS
  ? JSON.parse(process.env.OLCUM_TARGETS)
  : [
      { city: "Siirt", q: "kuaför", keywords: ["kuaför", "berber", "saç kesimi"] },
      { city: "İstanbul", q: "diş kliniği Kadıköy", keywords: ["diş hekimi", "diş kliniği", "implant"] },
    ];

describe("Faz 1 ölçümü", () => {
  it.skipIf(!process.env.DATAFORSEO_LOGIN)("7×7 tarama maliyeti ve süresi", async () => {
    setDbForTests(new JsonDb());
    setMapsForTests(createDataForSeo(process.env.DATAFORSEO_LOGIN!, process.env.DATAFORSEO_PASSWORD!));
    const rows: string[] = [];
    let total = 0;
    for (const t of TARGETS) {
      const city = findCity(t.city);
      if (!city) throw new Error(`Bilinmeyen şehir: ${t.city}`);
      const found = await getMaps().search(`${t.q} ${city.name}`, city.lat, city.lng);
      total += found.costUsd;
      const target = found.items[0];
      if (!target) {
        rows.push(`${t.city} / ${t.q}: işletme bulunamadı`);
        continue;
      }
      for (const kw of t.keywords) {
        const t0 = Date.now();
        const scan = await createScan({ userId: null, locationId: null, target, keyword: kw, size: 7, radiusKm: 2, mode: "live", isPublic: true });
        const done = await runLiveScan(scan.id);
        total += done?.cost_usd ?? 0;
        rows.push(
          `${t.city} | ${target.title} | "${kw}" | ${done?.status} | Ø${done?.avg_rank} | ilk3 %${done?.top3_pct} | görünür %${done?.found_pct} | $${done?.cost_usd?.toFixed(4)} | ${((Date.now() - t0) / 1000).toFixed(0)} sn`,
        );
      }
    }
    console.log(["şehir | işletme | kelime | durum | Ø sıra | ilk3 | görünür | maliyet | süre", ...rows, `TOPLAM: $${total.toFixed(4)}`].join("\n"));
    expect(rows.length).toBeGreaterThan(0);
  });
});
