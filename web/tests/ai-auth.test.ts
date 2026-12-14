import { describe, expect, it } from "vitest";
import {
  canAutoPublish,
  chat,
  draftMonthlyPosts,
  draftReviewReply,
  locative,
  looksTurkish,
  needsManualApproval,
  parsePostsJson,
  suggestKeywords,
  templatePosts,
  templateReply,
} from "@/lib/ai";
import { createSession, hashPassword, tokenFromRequest, userFromToken, verifyPassword } from "@/lib/auth-core";
import { profileScore } from "@/lib/profile-score";
import { mapMapsItem, mapReviewItem } from "@/lib/providers/dataforseo";
import { competitorInsights } from "@/lib/competitors";
import { freshDb, makeUser, TARGET } from "./helpers";

const LOC = { name: "Yıldız Kuaför", category: "Kuaför", signature: "Yıldız ekibi", tone: "samimi" as const, city: "Siirt" };

function fakeFetch(responses: (string | null)[]) {
  const calls: string[] = [];
  const f = (async (_url: string, init?: RequestInit) => {
    const model = JSON.parse(String(init?.body)).model as string;
    calls.push(model);
    const content = responses[calls.length - 1];
    if (content === null) return new Response("err", { status: 503 });
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
  }) as unknown as typeof fetch;
  return { f, calls };
}

describe("yorum onay kuralı", () => {
  it("1–3 yıldız her zaman elle onay ister", () => {
    for (const r of [1, 2, 3]) {
      expect(needsManualApproval(r)).toBe(true);
      expect(canAutoPublish(r, { autoReply: true, gbpConnected: true })).toBe(false);
    }
  });
  it("4–5 yıldız yalnızca otomatik cevap açık VE Google bağlıysa yayınlanabilir", () => {
    expect(canAutoPublish(5, { autoReply: true, gbpConnected: true })).toBe(true);
    expect(canAutoPublish(5, { autoReply: false, gbpConnected: true })).toBe(false);
    expect(canAutoPublish(4, { autoReply: true, gbpConnected: false })).toBe(false);
  });
});

describe("AI zinciri", () => {
  it("hata veren ve boş dönen modeli atlayıp sıradakine geçer", async () => {
    const { f, calls } = fakeFetch([null, "", "Merhaba Ayşe, güzel yorumunuz için çok teşekkür ederiz!"]);
    const r = await chat("s", "u", { key: "k", models: ["m1", "m2", "m3"], fetcher: f, validate: looksTurkish });
    expect(calls).toEqual(["m1", "m2", "m3"]);
    expect(r?.model).toBe("m3");
  });
  it("doğrulamayı geçemeyen (İngilizce) çıktıyı reddeder", async () => {
    const { f } = fakeFetch(["Thanks a lot for the review!"]);
    const r = await chat("s", "u", { key: "k", models: ["m1"], fetcher: f, validate: looksTurkish });
    expect(r).toBeNull();
  });
  it("anahtar yoksa şablona düşer", async () => {
    delete process.env.OPENROUTER_API_KEY;
    const r = await draftReviewReply({ rating: 2, author: "Mehmet Y.", text: "Bekledim" }, LOC);
    expect(r.model).toBe("sablon");
    expect(r.text).toContain("Mehmet");
    expect(r.text).toMatch(/özür/);
    expect(r.text).toContain("Yıldız ekibi");
  });
  it("şablon puana göre ton değiştirir", () => {
    expect(templateReply({ rating: 5, author: "Ayşe K." }, LOC)).toMatch(/teşekkür/);
    expect(templateReply({ rating: 1, author: "" }, LOC)).toMatch(/Değerli misafirimiz/);
  });
  it("gönderi JSON'u ayrıştırılır, eksikse şablon döner", async () => {
    const ok = parsePostsJson(
      'İşte: [{"kind":"teklif","title":"A","body":"b","cta":"c"},{"kind":"x","title":"B","body":"b"},{"title":"C","body":"b"},{"title":"D","body":"b"}]',
    );
    expect(ok).toHaveLength(4);
    expect(ok?.[1].kind).toBe("guncelleme");
    expect(parsePostsJson("[]")).toBeNull();
    const r = await draftMonthlyPosts(LOC, "2026-05");
    expect(r.posts).toHaveLength(4);
    expect(r.posts[0].title).toMatch(/Anneler Günü/);
  });
  it("Türkçe bulunma eki ünlü uyumu ve ünsüz benzeşmesine uyar", () => {
    expect(locative("Siirt", true)).toBe("Siirt'teki");
    expect(locative("İstanbul", true)).toBe("İstanbul'daki");
    expect(locative("Yıldız Kuaför")).toBe("Yıldız Kuaför'de");
    expect(locative("Ankara")).toBe("Ankara'da");
    expect(locative("Kırıkkale")).toBe("Kırıkkale'de");
    expect(locative("Muş", true)).toBe("Muş'taki");
    const posts = templatePosts({ name: "Yıldız Kuaför", category: "Kuaför", city: "Siirt" }, "2026-12");
    expect(posts.map((p) => p.body).join(" ")).toContain("Siirt'teki");
  });
  it("anahtar kelime önerileri şehir ve kategori içerir", () => {
    const k = suggestKeywords("Kuaför", "Siirt");
    expect(k).toContain("kuaför");
    expect(k).toContain("siirt kuaför");
    expect(k.length).toBeLessThanOrEqual(8);
  });
});

describe("oturum", () => {
  it("şifre özeti doğrulanır, yanlış şifre reddedilir", () => {
    const h = hashPassword("gizli-sifre-1");
    expect(verifyPassword("gizli-sifre-1", h)).toBe(true);
    expect(verifyPassword("yanlis", h)).toBe(false);
    expect(verifyPassword("x", "bozuk")).toBe(false);
  });
  it("token → kullanıcı; süresi dolan oturum silinir", async () => {
    const db = freshDb();
    const u = await makeUser(db);
    const token = await createSession(u.id, "mobile");
    expect((await userFromToken(token))?.id).toBe(u.id);
    expect(await userFromToken("x".repeat(43))).toBeNull();
    const s = (await db.list("sessions", {}))[0];
    await db.update("sessions", s.id, { expires_at: new Date(Date.now() - 1000).toISOString() });
    expect(await userFromToken(token)).toBeNull();
    expect(await db.count("sessions", {})).toBe(0);
  });
  it("Bearer başlığı ve çerezden token okur", () => {
    expect(tokenFromRequest(new Request("http://x", { headers: { authorization: "Bearer abc" } }))).toBe("abc");
    expect(tokenFromRequest(new Request("http://x", { headers: { cookie: "lang=tr; yk_session=tok%3D1" } }))).toBe("tok=1");
  });
});

describe("profil skoru ve sağlayıcı eşleme", () => {
  it("tam profil 100'e yakın, boş profil düşük", () => {
    expect(profileScore({ ...TARGET, website: "x", snippet: "y" }).score).toBe(100);
    expect(profileScore({ cid: "1", title: "a", lat: 0, lng: 0 }).score).toBe(0);
  });
  it("DataForSEO maps öğesini Listing'e çevirir", () => {
    const l = mapMapsItem({
      type: "maps_search",
      title: "Elit Kuaför",
      cid: 123,
      latitude: 37.9,
      longitude: 41.9,
      rating: { value: 4.6, votes_count: 88 },
      total_photos: 12,
      work_hours: { timetable: {} },
      domain: "elit.com",
      is_claimed: true,
    });
    expect(l).toMatchObject({ cid: "123", rating: 4.6, reviews: 88, photos: 12, has_hours: true, website: "https://elit.com" });
    expect(mapMapsItem({ type: "maps_search", title: "koordinatsız" })).toBeNull();
  });
  it("DataForSEO yorum öğesini çevirir", () => {
    const r = mapReviewItem({ type: "google_reviews_search", review_id: "r1", review_text: " Harika ", rating: { value: 5 }, timestamp: "2026-12-01 10:00:00 +00:00", profile_name: "Ali" });
    expect(r).toMatchObject({ source_id: "r1", text: "Harika", rating: 5, author: "Ali" });
    expect(r?.published_at).toBe("2026-12-01T10:00:00.000Z");
  });
});

describe("rakip yorum hızı", () => {
  it("30 gün içindeki ilk ve son tarama farkını hesaplar", () => {
    const now = new Date("2026-12-14T12:00:00Z");
    const mk = (day: string, reviews: number, own: number) => ({
      status: "done" as const,
      created_at: day,
      finished_at: day,
      target: { ...TARGET, reviews: own },
      keyword: "kuaför",
      grid_size: 7,
      avg_rank: 3.1,
      top3_pct: 60,
      competitors: [{ cid: "a", title: "A", rating: 4.5, reviews, top3: 3, seen: 5, avg_rank: 2 }],
    });
    const r = competitorInsights([mk("2026-11-20T00:00:00Z", 100, 50), mk("2026-12-10T00:00:00Z", 114, 52)], now);
    expect(r.rows[0].reviewDelta).toBe(14);
    expect(r.ownDelta).toBe(2);
    expect(r.latest?.finished_at).toBe("2026-12-10T00:00:00Z");
  });
});
