/**
 * Canlı duman testi (gerçek anahtarlar, ~$0.02): `npm run smoke`
 * - DataForSEO ile işletme arar, 3×3 anlık tarama yapar, sırayı ve maliyeti yazdırır.
 * - OpenRouter ile tek bir Türkçe yorum cevabı üretir.
 * Anahtar yoksa ilgili adım atlanır.
 */
import { describe, expect, it } from "vitest";
import { JsonDb, setDbForTests } from "@/lib/db";
import { setMapsForTests, getMaps } from "@/lib/providers";
import { createDataForSeo } from "@/lib/providers/dataforseo";
import { createScan, runLiveScan, scanPoints } from "@/lib/scan-service";
import { draftReviewReply } from "@/lib/ai";
import { findCity } from "@/lib/cities";

const CITY = process.env.SMOKE_CITY || "Siirt";
const QUERY = process.env.SMOKE_QUERY || "kuaför";

describe("canlı duman", () => {
  it.skipIf(!process.env.DATAFORSEO_LOGIN)("DataForSEO: arama + 3×3 tarama", async () => {
    setDbForTests(new JsonDb());
    setMapsForTests(createDataForSeo(process.env.DATAFORSEO_LOGIN!, process.env.DATAFORSEO_PASSWORD!));
    const city = findCity(CITY)!;
    const t0 = Date.now();
    const found = await getMaps().search(`${QUERY} ${city.name}`, city.lat, city.lng);
    console.log(`arama: ${found.items.length} sonuç, $${found.costUsd}`);
    expect(found.items.length).toBeGreaterThan(0);
    const target = found.items[0];
    console.log(`hedef: ${target.title} (cid ${target.cid}) ★${target.rating} (${target.reviews})`);
    const scan = await createScan({ userId: null, locationId: null, target, keyword: QUERY, size: 3, radiusKm: 1, mode: "live", isPublic: true });
    const done = await runLiveScan(scan.id);
    const pts = await scanPoints(scan.id);
    console.log(`tarama: ${done?.status} · sıralar ${pts.map((p) => p.rank ?? "-").join(",")} · Ø${done?.avg_rank} · $${done?.cost_usd} · ${((Date.now() - t0) / 1000).toFixed(1)} sn`);
    expect(done?.status).toBe("done");
  });

  it.skipIf(!process.env.OPENROUTER_API_KEY)("OpenRouter: Türkçe yorum cevabı", async () => {
    const r = await draftReviewReply(
      { rating: 2, author: "Mehmet Yılmaz", text: "Randevu saatinde gittim ama 40 dakika bekledim, kimse bilgi vermedi." },
      { name: "Yıldız Kuaför", category: "Kuaför", signature: "Yıldız Kuaför ekibi", tone: "samimi" },
    );
    console.log(`model: ${r.model}\n${r.text}`);
    expect(r.model).not.toBe("sablon");
  });
});
