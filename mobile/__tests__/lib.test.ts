import { apiRequest, ApiError, normalizeBaseUrl } from "@/lib/api";
import { monthLabel, pct, rankBand, rankLabel, shiftMonth, stars, trendSummary, trialDaysLeft } from "@/lib/format";

function fakeFetch(status: number, body: string, capture?: (url: string, init: RequestInit) => void) {
  return (async (url: string, init: RequestInit) => {
    capture?.(url, init);
    return new Response(body, { status, headers: { "content-type": "application/json" } });
  }) as unknown as typeof fetch;
}

describe("normalizeBaseUrl", () => {
  it("şemayı ekler, yolu ve sondaki / işaretini atar", () => {
    expect(normalizeBaseUrl("yakinda.app/")).toBe("https://yakinda.app");
    expect(normalizeBaseUrl("http://localhost:3900/panel")).toBe("http://localhost:3900");
    expect(normalizeBaseUrl("  ")).toBeNull();
    expect(normalizeBaseUrl("http://")).toBeNull();
  });
});

describe("apiRequest", () => {
  it("Bearer token ve JSON gövdesi gönderir", async () => {
    let seen: { url: string; init: RequestInit } | null = null;
    const r = await apiRequest<{ ok: boolean }>(
      "/api/x",
      { method: "POST", json: { a: 1 } },
      { baseUrl: "https://s", token: "tok", fetcher: fakeFetch(200, '{"ok":true}', (url, init) => (seen = { url, init })) },
    );
    expect(r.ok).toBe(true);
    expect(seen!.url).toBe("https://s/api/x");
    const h = seen!.init.headers as Record<string, string>;
    expect(h.authorization).toBe("Bearer tok");
    expect(h["content-type"]).toBe("application/json");
    expect(seen!.init.body).toBe('{"a":1}');
  });

  it("sunucunun hata mesajını taşır", async () => {
    await expect(apiRequest("/x", {}, { baseUrl: "https://s", fetcher: fakeFetch(429, '{"error":"Aylık elle tarama hakkınız doldu"}') })).rejects.toMatchObject({
      status: 429,
      message: "Aylık elle tarama hakkınız doldu",
    });
  });

  it("JSON olmayan yanıtta (yanlış adres) anlaşılır hata verir", async () => {
    const p = apiRequest("/x", {}, { baseUrl: "https://s", fetcher: fakeFetch(200, "<html>nope</html>") });
    await expect(p).rejects.toBeInstanceOf(ApiError);
    await expect(p).rejects.toThrow(/Sunucu adresi/);
  });

  it("ağ hatasında status 0 döner", async () => {
    const boom = (async () => {
      throw new TypeError("Network request failed");
    }) as unknown as typeof fetch;
    await expect(apiRequest("/x", {}, { baseUrl: "https://s", fetcher: boom })).rejects.toMatchObject({ status: 0 });
  });
});

describe("biçimlendirme", () => {
  it("sıra bantları web ile aynı", () => {
    expect(rankBand(1)).toBe("top3");
    expect(rankBand(4)).toBe("mid");
    expect(rankBand(11)).toBe("low");
    expect(rankBand(null)).toBe("none");
    expect(rankBand(21)).toBe("none");
    expect(rankLabel(21)).toBe("20+");
    expect(rankLabel(5)).toBe("5");
  });
  it("yüzde, yıldız, ay", () => {
    expect(pct(84)).toBe("%84");
    expect(pct(null)).toBe("%0");
    expect(stars(4)).toBe("★★★★☆");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(monthLabel("2026-12").toLocaleLowerCase("tr")).toContain("aralık");
  });
  it("trend özeti: düşük sıra iyileşmedir", () => {
    expect(trendSummary([{ avg_rank: 5 }])).toBeNull();
    expect(trendSummary([{ avg_rank: 5.2 }, { avg_rank: 3.1 }])).toMatchObject({ better: true });
    expect(trendSummary([{ avg_rank: 3 }, { avg_rank: 4.5 }])).toMatchObject({ worse: true });
    expect(trendSummary([{ avg_rank: 3 }, { avg_rank: 3 }])?.text).toMatch(/değişmedi/);
  });
  it("deneme gün sayısı", () => {
    const now = new Date("2026-12-14T12:00:00Z");
    expect(trialDaysLeft("2026-12-28T12:00:00Z", now)).toBe(14);
    expect(trialDaysLeft("2026-12-01T00:00:00Z", now)).toBe(0);
    expect(trialDaysLeft(null, now)).toBe(0);
  });
});
