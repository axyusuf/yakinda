import type { Listing } from "../types";
import { distanceKm } from "../grid";
import { CITIES } from "../cities";
import type { MapsProvider, RankQuery, RawReview } from "./types";

/**
 * Anahtarsız geliştirme için gerçekçi sahte sağlayıcı. Aynı girdi her zaman aynı sonucu verir:
 * işletmeler merkeze yakınken üstte, uzaklaştıkça aşağıda çıkar (gerçek yerel aramaya benzer).
 */

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed: string) {
  let a = hashStr(seed) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PREFIXES = [
  "Yıldız", "Elit", "Moda", "Park", "Merkez", "Güneş", "Lale", "Nur", "Kristal", "Vip",
  "Bulvar", "Kent", "Paşa", "Çınar", "Mavi", "Altın", "Doğa", "Asil", "Saray", "Yeni",
  "Gül", "Ada", "Ekol", "Zirve", "Pırlanta",
];
const SUFFIXES = ["", " Salonu", " Merkezi", " Studio", " Evi", " Plus"];

const CATEGORY_WORDS: [RegExp, string][] = [
  [/kuaf|berber|sa[cç]|g[uü]zellik/i, "Kuaför"],
  [/di[sş]|dental|ortodont/i, "Diş Kliniği"],
  [/restoran|lokanta|kebap|yemek|pide|d[oö]ner/i, "Restoran"],
  [/kafe|cafe|kahve/i, "Kafe"],
  [/eczane/i, "Eczane"],
  [/oto|tamir|servis|lastik/i, "Oto Servis"],
  [/emlak/i, "Emlak Ofisi"],
  [/veteriner|pet/i, "Veteriner"],
  [/spor|fitness|gym/i, "Spor Salonu"],
  [/f[ıi]r[ıi]n|pastane|tatl/i, "Fırın"],
];

export function guessCategory(text: string): string {
  for (const [re, cat] of CATEGORY_WORDS) if (re.test(text)) return cat;
  return "Yerel işletme";
}

function titleCase(s: string) {
  return s
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toLocaleUpperCase("tr") + w.slice(1))
    .join(" ");
}

function makeListing(title: string, lat: number, lng: number, seed: string, category: string): Listing {
  const r = rng(`${seed}|${title}`);
  return {
    cid: `mock-${hashStr(`${title}|${lat.toFixed(3)}|${lng.toFixed(3)}`)}`,
    place_id: null,
    title,
    category,
    address: `${Math.floor(r() * 120) + 1}. Sokak No:${Math.floor(r() * 40) + 1}`,
    lat,
    lng,
    rating: Math.round((3.6 + r() * 1.35) * 10) / 10,
    reviews: Math.floor(5 + r() ** 2 * 420),
    photos: Math.floor(r() * 90),
    phone: r() > 0.15 ? `0${500 + Math.floor(r() * 59)} ${100 + Math.floor(r() * 899)} ${10 + Math.floor(r() * 89)} ${10 + Math.floor(r() * 89)}` : null,
    website: r() > 0.55 ? `https://www.${title.toLocaleLowerCase("tr").replace(/[^a-z0-9]+/g, "")}.com` : null,
    has_hours: r() > 0.2,
    is_claimed: r() > 0.12,
    snippet: r() > 0.5 ? `${category} hizmeti` : null,
  };
}

function scatter(seed: string, lat: number, lng: number, km: number) {
  const r = rng(seed);
  const ang = r() * Math.PI * 2;
  const d = Math.sqrt(r()) * km;
  return {
    lat: lat + (d * Math.sin(ang)) / 111.32,
    lng: lng + (d * Math.cos(ang)) / (111.32 * Math.cos((lat * Math.PI) / 180)),
  };
}

function competitorPool(keyword: string, anchorLat: number, anchorLng: number): Listing[] {
  const cat = guessCategory(keyword);
  const word = titleCase(keyword.replace(/(en iyi|yakınımdaki|yakın|fiyatları|fiyat)/gi, "").trim() || cat);
  const anchor = `${anchorLat.toFixed(2)},${anchorLng.toFixed(2)}`;
  const r = rng(`pool|${keyword}|${anchor}`);
  const out: Listing[] = [];
  const used = new Set<string>();
  while (out.length < 22) {
    const name = `${PREFIXES[Math.floor(r() * PREFIXES.length)]} ${word}${SUFFIXES[Math.floor(r() * SUFFIXES.length)]}`;
    if (used.has(name)) continue;
    used.add(name);
    const p = scatter(`pos|${name}|${anchor}`, anchorLat, anchorLng, 4.5);
    out.push(makeListing(name, p.lat, p.lng, anchor, cat));
  }
  return out;
}

function score(l: Listing, lat: number, lng: number): number {
  const prominence = ((l.rating ?? 3.5) - 3.5) * 2 + Math.log10((l.reviews ?? 0) + 1) * 1.2;
  const d = distanceKm(lat, lng, l.lat, l.lng);
  const noise = (rng(`n|${l.cid}|${lat.toFixed(4)}|${lng.toFixed(4)}`)() - 0.5) * 1.6;
  return prominence - d * 1.6 + noise;
}

function rankList(q: RankQuery): Listing[] {
  const anchor = q.hint ?? { lat: Math.round(q.lat * 20) / 20, lng: Math.round(q.lng * 20) / 20 };
  const pool = competitorPool(q.keyword, anchor.lat, anchor.lng);
  if (q.hint && !pool.some((p) => p.cid === q.hint!.cid)) pool.push(q.hint);
  return pool
    .map((l) => ({ l, s: score(l, q.lat, q.lng) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 20)
    .map((x) => x.l);
}

const REVIEW_TEXTS: [number, string][] = [
  [5, "Çok memnun kaldım, ilgileri için teşekkürler. Kesinlikle tavsiye ederim."],
  [5, "Hızlı ve özenli hizmet. Fiyatlar da makul, tekrar geleceğim."],
  [5, "Çalışanlar çok güler yüzlü, ortam tertemiz."],
  [4, "Genel olarak iyiydi ama biraz bekledim."],
  [4, "Hizmet güzel, otopark biraz sıkıntılı."],
  [3, "Fena değil ama beklentimin altında kaldı."],
  [2, "Randevu saatine uyulmadı, yarım saat bekledim."],
  [1, "Hiç ilgilenmediler, telefonlara da çıkmıyorlar. Memnun kalmadım."],
  [5, "Mahallenin en iyisi, yıllardır buraya geliyorum."],
  [4, "Kaliteli iş çıkarıyorlar, sadece biraz pahalı."],
];
const AUTHORS = ["Ayşe K.", "Mehmet Y.", "Zeynep A.", "Emre T.", "Elif S.", "Burak D.", "Fatma Ö.", "Can B.", "Selin G.", "Ahmet Ç."];

function isoWeek(d: Date): number {
  return Math.floor(d.getTime() / (7 * 24 * 3600 * 1000));
}

export function mockReviews(cid: string, now = new Date()): RawReview[] {
  const week = isoWeek(now);
  const out: RawReview[] = [];
  // Son 6 haftanın her birinde 1–2 yorum: her hafta senkronda yeni yorum görünür.
  for (let w = week; w > week - 6; w--) {
    const r = rng(`rev|${cid}|${w}`);
    const n = 1 + Math.floor(r() * 2);
    for (let i = 0; i < n; i++) {
      const [rating, text] = REVIEW_TEXTS[Math.floor(r() * REVIEW_TEXTS.length)];
      out.push({
        source_id: `${cid}-w${w}-${i}`,
        author: AUTHORS[Math.floor(r() * AUTHORS.length)],
        rating,
        text,
        published_at: new Date((w * 7 + 3) * 24 * 3600 * 1000 + i * 3600 * 1000).toISOString(),
        owner_answer: null,
      });
    }
  }
  return out;
}

function encodeTask(obj: unknown) {
  return `mock:${Buffer.from(JSON.stringify(obj)).toString("base64url")}`;
}
function decodeTask<T>(id: string): T {
  return JSON.parse(Buffer.from(id.slice(5), "base64url").toString("utf8")) as T;
}

export const mockProvider: MapsProvider = {
  name: "mock",
  async search(query, lat, lng) {
    // Rota "ad + şehir" gönderir; sahte işletme adına şehir eklenmesin.
    const city = CITIES.find((c) => query.trim().toLocaleLowerCase("tr").endsWith(` ${c.name.toLocaleLowerCase("tr")}`));
    const q = city ? query.trim().slice(0, -city.name.length).trim() : query.trim();
    const cat = guessCategory(q);
    const base = titleCase(q);
    const titles = [base, `${base} 2`, `${PREFIXES[hashStr(q) % PREFIXES.length]} ${base}`, `${base} ${SUFFIXES[2].trim()}`, `Yeni ${base}`];
    const items = titles.map((t, i) => {
      const p = scatter(`s|${t}|${i}`, lat, lng, 3);
      return makeListing(t, p.lat, p.lng, "search", cat);
    });
    return { items, costUsd: 0 };
  },
  async rankAt(q) {
    return { items: rankList(q), costUsd: 0 };
  },
  async postRankTasks(qs) {
    return { taskIds: qs.map((q) => encodeTask(q)), costUsd: 0 };
  },
  async getRankTask(taskId) {
    return { ready: true, items: rankList(decodeTask<RankQuery>(taskId)) };
  },
  async postReviewsTask(target) {
    return { taskId: encodeTask({ cid: target.cid }), costUsd: 0 };
  },
  async getReviewsTask(taskId) {
    const { cid } = decodeTask<{ cid: string }>(taskId);
    return { ready: true, items: mockReviews(cid) };
  },
};
