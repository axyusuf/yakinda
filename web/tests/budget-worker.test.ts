import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { assertBudget, BudgetError, monthSpend, rateLimit, recordUsage } from "@/lib/budget";
import { createLocation, scheduleDueScans, startManualScan } from "@/lib/location-service";
import { runLiveScan, createScan } from "@/lib/scan-service";
import { workerTick } from "@/lib/worker";
import { adminPlanPatch, effectivePlan } from "@/lib/plans";
import { mockProvider } from "@/lib/providers/mock";
import type { MapsProvider } from "@/lib/providers";
import { freshDb, makeUser, TARGET } from "./helpers";

const paid: MapsProvider = {
  ...mockProvider,
  name: "dataforseo",
  async rankAt(q) {
    const r = await mockProvider.rankAt(q);
    return { ...r, costUsd: 0.002 };
  },
  async postRankTasks(qs) {
    const r = await mockProvider.postRankTasks(qs);
    return { ...r, costUsd: qs.length * 0.0006 };
  },
};

describe("bütçe tavanı", () => {
  beforeEach(() => {
    process.env.MAX_MONTHLY_API_USD = "1";
  });
  afterEach(() => {
    delete process.env.MAX_MONTHLY_API_USD;
  });

  it("harcama tavanı aşacaksa reddeder", async () => {
    freshDb();
    await recordUsage("maps_live", 400, 0.9, null);
    expect(await monthSpend()).toBeCloseTo(0.9);
    await expect(assertBudget(0.05)).resolves.toBeUndefined();
    await expect(assertBudget(0.2)).rejects.toBeInstanceOf(BudgetError);
  });

  it("tavan doluyken ücretli tarama başlamaz, maliyet yazılmaz", async () => {
    freshDb(paid);
    await recordUsage("maps_live", 1, 0.999, null);
    const scan = await createScan({ userId: null, locationId: null, target: TARGET, keyword: "kuaför", size: 5, radiusKm: 2, mode: "live", isPublic: true });
    const r = await runLiveScan(scan.id);
    expect(r?.status).toBe("failed");
    expect(await monthSpend()).toBeCloseTo(0.999);
  });

  it("worker tavan dolunca durur ve yöneticiye bir kez e-posta yazar", async () => {
    const db = freshDb(paid);
    process.env.ADMIN_EMAILS = "admin@test.com";
    const u = await makeUser(db);
    await createLocation(u, TARGET, "Siirt", ["kuaför"]);
    await recordUsage("maps_live", 1, 0.999, null);
    const s1 = await workerTick();
    expect(s1.budgetStop).toBe(true);
    await workerTick();
    const mails = await db.list("outbox", {});
    expect(mails.filter((m) => m.to === "admin@test.com")).toHaveLength(1);
    delete process.env.ADMIN_EMAILS;
  });
});

describe("hız sınırı", () => {
  it("aynı anahtar için günlük sınırı uygular", async () => {
    freshDb();
    await rateLimit("free_scan", "ip1", 2);
    await rateLimit("free_scan", "ip1", 2);
    await expect(rateLimit("free_scan", "ip1", 2)).rejects.toThrow();
    await expect(rateLimit("free_scan", "ip2", 2)).resolves.toBeUndefined();
  });
});

describe("haftalık takip", () => {
  it("vadesi gelen kelimeleri tarar, 7 gün dolmadan tekrar taramaz", async () => {
    const db = freshDb();
    const u = await makeUser(db);
    await createLocation(u, TARGET, "Siirt", ["kuaför", "berber"]);
    expect(await scheduleDueScans()).toBe(2);
    expect(await scheduleDueScans()).toBe(0);
    // 8 gün sonra (deneme hâlâ sürüyor) iki kelimenin vadesi yeniden dolar.
    expect(await scheduleDueScans(new Date(Date.now() + 8 * 864e5))).toBe(2);
  });

  it("deneme süresi biten kullanıcı için otomatik tarama açılmaz", async () => {
    const db = freshDb();
    const u = await makeUser(db);
    await createLocation(u, TARGET, "Siirt", ["kuaför"]);
    const afterTrial = new Date(Date.now() + 20 * 864e5);
    expect(await scheduleDueScans(afterTrial)).toBe(0);
  });

  it("worker bekleyen standart taramaları bitirir", async () => {
    const db = freshDb();
    const u = await makeUser(db);
    await createLocation(u, TARGET, "Siirt", ["kuaför"]);
    const s = await workerTick();
    expect(s.scheduled).toBe(1);
    expect(s.finished).toBe(1);
    const scans = await db.list("scans", {});
    expect(scans[0].status).toBe("done");
  });
});

describe("yönetici plan ataması", () => {
  const now = new Date("2026-12-14T00:00:00Z");
  it("ücretli esnaf atanınca deneme tarihi silinir, deneme bitince free'ye düşmez", () => {
    const p = adminPlanPatch({ plan: "esnaf" }, now);
    expect(p).toEqual({ plan: "esnaf", trial_ends_at: null });
    expect(effectivePlan({ plan: "esnaf", trial_ends_at: p.trial_ends_at ?? null }, new Date("2027-06-01"))).toBe("esnaf");
  });
  it("deneme uzatma esnaf + yeni bitiş tarihi verir", () => {
    const p = adminPlanPatch({ extendTrialDays: 14 }, now);
    expect(p.plan).toBe("esnaf");
    expect(p.trial_ends_at).toBe("2026-12-28T00:00:00.000Z");
    expect(effectivePlan({ plan: "esnaf", trial_ends_at: p.trial_ends_at! }, new Date("2027-01-05"))).toBe("free");
  });
});

describe("plan sınırları", () => {
  it("esnaf planında 1 konum, 5 kelime", async () => {
    const db = freshDb();
    const u = await makeUser(db);
    const loc = await createLocation(u, TARGET, "Siirt", ["a1", "a2", "a3", "a4", "a5", "a6", "a7"]);
    expect(await db.count("keywords", { location_id: loc.id })).toBe(5);
    await expect(createLocation(u, { ...TARGET, cid: "x2" }, "Siirt", ["k"])).rejects.toThrow(/sınır/);
  });

  it("deneme bitmiş kullanıcı konum ekleyemez", async () => {
    const db = freshDb();
    const u = await makeUser(db, { trial_ends_at: new Date(Date.now() - 864e5).toISOString() });
    await expect(createLocation(u, TARGET, "Siirt", ["k"])).rejects.toThrow(/Deneme/);
  });

  it("aylık elle tarama kotası", async () => {
    const db = freshDb();
    const u = await makeUser(db);
    const loc = await createLocation(u, TARGET, "Siirt", ["kuaför"]);
    for (let i = 0; i < 10; i++) await startManualScan(u, loc, "kuaför");
    await expect(startManualScan(u, loc, "kuaför")).rejects.toThrow(/hakkınız/);
  });
});
