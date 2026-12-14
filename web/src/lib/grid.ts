/** Izgara üretimi ve metrikler — saf fonksiyonlar (sunucu + istemci + mobil ile aynı mantık). */

export const NOT_FOUND_RANK = 21; // ilk 20'de yoksa ortalamaya 21 olarak girer
export const GRID_SIZES = [3, 5, 7, 9] as const;
export const KM_PER_DEG_LAT = 111.32;

export interface GridPoint {
  idx: number;
  row: number;
  col: number;
  lat: number;
  lng: number;
}

/**
 * Merkez etrafında size×size nokta üretir. radiusKm merkezden kenar noktaya (yatay/dikey) mesafedir.
 * Satır 0 = kuzey, sütun 0 = batı.
 */
export function gridPoints(centerLat: number, centerLng: number, size: number, radiusKm: number): GridPoint[] {
  if (!Number.isInteger(size) || size < 1 || size % 2 === 0) {
    throw new Error("Izgara boyu tek sayı olmalı (3, 5, 7, 9)");
  }
  if (!(radiusKm > 0)) throw new Error("Yarıçap pozitif olmalı");
  if (Math.abs(centerLat) > 85) throw new Error("Enlem ±85 dışında desteklenmiyor");

  const half = (size - 1) / 2;
  const stepKm = half === 0 ? 0 : radiusKm / half;
  const cosLat = Math.cos((centerLat * Math.PI) / 180);
  const pts: GridPoint[] = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const dyKm = (half - row) * stepKm; // kuzey pozitif
      const dxKm = (col - half) * stepKm; // doğu pozitif
      const lat = centerLat + dyKm / KM_PER_DEG_LAT;
      let lng = centerLng + dxKm / (KM_PER_DEG_LAT * cosLat);
      if (lng > 180) lng -= 360;
      if (lng < -180) lng += 360;
      pts.push({ idx: row * size + col, row, col, lat: round6(lat), lng: round6(lng) });
    }
  }
  return pts;
}

function round6(n: number) {
  return Math.round(n * 1e6) / 1e6;
}

/** Haversine mesafesi (km). */
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** Arama yapılacak harita yakınlığı: dar ızgarada yakın, geniş ızgarada uzak bakış. */
export function zoomForRadius(radiusKm: number): number {
  if (radiusKm <= 0.75) return 16;
  if (radiusKm <= 1.5) return 15;
  if (radiusKm <= 3) return 14;
  return 13;
}

export interface Metrics {
  avgRank: number;
  top3Pct: number;
  foundPct: number;
}

export function computeMetrics(ranks: (number | null)[]): Metrics {
  if (ranks.length === 0) return { avgRank: NOT_FOUND_RANK, top3Pct: 0, foundPct: 0 };
  let sum = 0;
  let top3 = 0;
  let found = 0;
  for (const r of ranks) {
    const v = r === null || r < 1 || r > 20 ? NOT_FOUND_RANK : r;
    sum += v;
    if (v <= 3) top3++;
    if (v <= 20) found++;
  }
  return {
    avgRank: Math.round((sum / ranks.length) * 10) / 10,
    top3Pct: Math.round((top3 / ranks.length) * 100),
    foundPct: Math.round((found / ranks.length) * 100),
  };
}

export type RankBand = "top3" | "mid" | "low" | "none";

export function rankBand(rank: number | null): RankBand {
  if (rank === null || rank > 20) return "none";
  if (rank <= 3) return "top3";
  if (rank <= 10) return "mid";
  return "low";
}

export const BAND_COLORS: Record<RankBand, string> = {
  top3: "#0E9F6E",
  mid: "#E3A008",
  low: "#E8590C",
  none: "#C81E1E",
};

/** Türkçe-duyarlı ad normalizasyonu: büyük/küçük harf, noktalama, fazla boşluk. */
export function normalizeName(s: string): string {
  return s
    .toLocaleLowerCase("tr")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export interface RankedItem {
  cid?: string | null;
  place_id?: string | null;
  title: string;
}

/** Hedef işletmenin listedeki sırası (1 tabanlı). Önce cid, sonra place_id, en son ad eşleşmesi. */
export function findRank(items: RankedItem[], target: RankedItem): number | null {
  const byCid = target.cid ? items.findIndex((i) => i.cid && i.cid === target.cid) : -1;
  if (byCid >= 0) return byCid + 1;
  const byPlace = target.place_id ? items.findIndex((i) => i.place_id && i.place_id === target.place_id) : -1;
  if (byPlace >= 0) return byPlace + 1;
  const name = normalizeName(target.title);
  if (!name) return null;
  const byName = items.findIndex((i) => normalizeName(i.title) === name);
  return byName >= 0 ? byName + 1 : null;
}

/** İşletmenin Google Haritalar bağlantısı: place_id varsa onunla, yoksa sayısal cid ile, o da yoksa ad + şehir araması. */
export function googleMapsUrl(l: { name: string; city?: string | null; place_id?: string | null; cid?: string | null }): string {
  if (l.place_id) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.name)}&query_place_id=${encodeURIComponent(l.place_id)}`;
  if (l.cid && /^\d+$/.test(l.cid)) return `https://maps.google.com/?cid=${l.cid}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([l.name, l.city].filter(Boolean).join(" "))}`;
}
