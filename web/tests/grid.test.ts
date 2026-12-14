import { describe, expect, it } from "vitest";
import { computeMetrics, distanceKm, findRank, gridPoints, normalizeName, rankBand, zoomForRadius } from "@/lib/grid";

describe("gridPoints", () => {
  it("N×N nokta üretir, merkez tam ortada", () => {
    const pts = gridPoints(37.9333, 41.95, 7, 2);
    expect(pts).toHaveLength(49);
    const c = pts[24];
    expect(c.row).toBe(3);
    expect(c.col).toBe(3);
    expect(c.lat).toBeCloseTo(37.9333, 5);
    expect(c.lng).toBeCloseTo(41.95, 5);
  });

  it("kenar noktalar merkezden yarıçap kadar uzakta", () => {
    const pts = gridPoints(41.0082, 28.9784, 5, 3);
    const center = pts[12];
    const north = pts[2]; // satır 0, orta sütun
    const east = pts[14]; // orta satır, son sütun
    expect(distanceKm(center.lat, center.lng, north.lat, north.lng)).toBeCloseTo(3, 1);
    expect(distanceKm(center.lat, center.lng, east.lat, east.lng)).toBeCloseTo(3, 1);
    expect(north.lat).toBeGreaterThan(center.lat);
    expect(east.lng).toBeGreaterThan(center.lng);
  });

  it("köşe nokta köşegen mesafede (√2 × yarıçap)", () => {
    const pts = gridPoints(39.93, 32.86, 3, 1);
    expect(distanceKm(pts[4].lat, pts[4].lng, pts[0].lat, pts[0].lng)).toBeCloseTo(Math.SQRT2, 1);
  });

  it("çift boyu ve geçersiz girdiyi reddeder", () => {
    expect(() => gridPoints(0, 0, 4, 1)).toThrow();
    expect(() => gridPoints(0, 0, 5, 0)).toThrow();
    expect(() => gridPoints(89, 0, 5, 1)).toThrow();
  });

  it("180. meridyeni geçince boylamı sarar", () => {
    const pts = gridPoints(0, 179.99, 3, 5);
    for (const p of pts) {
      expect(p.lng).toBeGreaterThanOrEqual(-180);
      expect(p.lng).toBeLessThanOrEqual(180);
    }
    expect(pts[2].lng).toBeLessThan(0);
  });

  it("yarıçapa göre yakınlık seçer", () => {
    expect(zoomForRadius(0.5)).toBe(16);
    expect(zoomForRadius(2)).toBe(14);
    expect(zoomForRadius(5)).toBe(13);
  });
});

describe("computeMetrics", () => {
  it("bulunamayan nokta 21 sayılır", () => {
    const m = computeMetrics([1, 2, null, 21]);
    expect(m.avgRank).toBe(11.3); // (1+2+21+21)/4
    expect(m.top3Pct).toBe(50);
    expect(m.foundPct).toBe(50);
  });
  it("boş liste", () => {
    expect(computeMetrics([])).toEqual({ avgRank: 21, top3Pct: 0, foundPct: 0 });
  });
  it("renk bantları", () => {
    expect(rankBand(1)).toBe("top3");
    expect(rankBand(7)).toBe("mid");
    expect(rankBand(15)).toBe("low");
    expect(rankBand(null)).toBe("none");
  });
});

describe("findRank / normalizeName", () => {
  const items = [
    { cid: "a", title: "Elit Kuaför" },
    { cid: "b", place_id: "P2", title: "ŞIK SAÇ TASARIM" },
    { cid: "c", title: "Yıldız Kuaför & Güzellik" },
  ];
  it("önce cid ile bulur", () => expect(findRank(items, { cid: "c", title: "x" })).toBe(3));
  it("cid yoksa place_id ile bulur", () => expect(findRank(items, { cid: "zz", place_id: "P2", title: "x" })).toBe(2));
  it("en son Türkçe-duyarlı ad eşleşmesi", () => {
    expect(findRank(items, { cid: "zz", title: "şık saç tasarım" })).toBe(2);
    expect(findRank(items, { cid: "zz", title: "yildiz kuafor guzellik" })).toBe(3);
  });
  it("bulunamazsa null", () => expect(findRank(items, { cid: "zz", title: "Başka" })).toBeNull());
  it("İ/ı ve noktalama normalize edilir", () => {
    expect(normalizeName("İSTANBUL Diş-Kliniği")).toBe("istanbul dis klinigi");
    expect(normalizeName("Işık Fırın")).toBe("isik firin");
  });
});
