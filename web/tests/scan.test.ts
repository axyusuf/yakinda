import { beforeEach, describe, expect, it } from "vitest";
import { aggregateCompetitors, createScan, pollScan, postStandardScan, runLiveScan, scanPoints } from "@/lib/scan-service";
import { mockProvider } from "@/lib/providers/mock";
import type { MapsProvider } from "@/lib/providers";
import { freshDb, TARGET } from "./helpers";

describe("tarama akışı (mock sağlayıcı)", () => {
  beforeEach(() => {
    freshDb();
  });

  it("canlı tarama: tüm noktalar biter, metrikler ve rakipler hesaplanır", async () => {
    const scan = await createScan({ userId: null, locationId: null, target: TARGET, keyword: "kuaför", size: 5, radiusKm: 2, mode: "live", isPublic: true });
    const done = await runLiveScan(scan.id);
    expect(done?.status).toBe("done");
    const pts = await scanPoints(scan.id);
    expect(pts).toHaveLength(25);
    expect(pts.every((p) => p.status === "done")).toBe(true);
    // İşletme kendi konumunda (merkez) iyi, uzakta daha kötü sıralanmalı.
    const center = pts[12].rank ?? 21;
    const corners = [pts[0], pts[4], pts[20], pts[24]].map((p) => p.rank ?? 21);
    expect(center).toBeLessThanOrEqual(Math.min(...corners));
    expect(done?.avg_rank).toBeGreaterThan(0);
    expect(done?.competitors.length).toBeGreaterThan(0);
    expect(done?.competitors.some((c) => c.cid === TARGET.cid)).toBe(false);
  });

  it("aynı girdi aynı sonucu verir (deterministik mock)", async () => {
    const a = await createScan({ userId: null, locationId: null, target: TARGET, keyword: "kuaför", size: 3, radiusKm: 1, mode: "live", isPublic: true });
    const b = await createScan({ userId: null, locationId: null, target: TARGET, keyword: "kuaför", size: 3, radiusKm: 1, mode: "live", isPublic: true });
    await runLiveScan(a.id);
    await runLiveScan(b.id);
    const ra = (await scanPoints(a.id)).map((p) => p.rank);
    const rb = (await scanPoints(b.id)).map((p) => p.rank);
    expect(ra).toEqual(rb);
  });

  it("standart kuyruk: görev gönder → yokla → bitir", async () => {
    const scan = await createScan({ userId: null, locationId: null, target: TARGET, keyword: "berber", size: 3, radiusKm: 1, mode: "standard", isPublic: false });
    const posted = await postStandardScan(scan.id);
    expect(posted?.status).toBe("pending");
    expect((await scanPoints(scan.id)).every((p) => p.task_id)).toBe(true);
    const done = await pollScan(scan.id);
    expect(done?.status).toBe("done");
  });

  it("görev hazır değilse tarama beklemede kalır", async () => {
    const notReady: MapsProvider = { ...mockProvider, async getRankTask() { return { ready: false, items: [] }; } };
    freshDb(notReady);
    const scan = await createScan({ userId: null, locationId: null, target: TARGET, keyword: "berber", size: 3, radiusKm: 1, mode: "standard", isPublic: false });
    await postStandardScan(scan.id);
    const r = await pollScan(scan.id);
    expect(r?.status).toBe("pending");
  });

  it("sağlayıcı tamamen çökerse tarama 'failed' olur", async () => {
    const broken: MapsProvider = { ...mockProvider, async rankAt() { throw new Error("ağ hatası"); } };
    freshDb(broken);
    const scan = await createScan({ userId: null, locationId: null, target: TARGET, keyword: "x", size: 3, radiusKm: 1, mode: "live", isPublic: true });
    const r = await runLiveScan(scan.id);
    expect(r?.status).toBe("failed");
  });
});

describe("aggregateCompetitors", () => {
  it("hedefi (cid veya ad) dışarıda bırakır, ilk 3 sayısına göre sıralar", () => {
    const top = (ids: string[]) => ids.map((id) => ({ cid: id, title: id === "t2" ? "yıldız kuaför" : id, rating: 4, reviews: 10 }));
    const res = aggregateCompetitors(
      [{ top: top(["a", "b", "c"]) }, { top: top(["a", "t2", "b"]) }, { top: top(["mock-target-1", "a", "d"]) }],
      { cid: "mock-target-1", title: "Yıldız Kuaför" },
    );
    expect(res.map((r) => r.cid)).toEqual(["a", "b", "c", "d"]);
    expect(res[0].top3).toBe(3);
    expect(res[0].avg_rank).toBeCloseTo(1.3, 1);
  });
});
