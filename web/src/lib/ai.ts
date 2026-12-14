import type { Location, Post, Review, Tone } from "./types";

/**
 * Yapay zeka katmanı: OpenRouter ücretsiz model zinciri (sırayla dener).
 * Anahtar yoksa veya tüm modeller düşerse kural tabanlı Türkçe şablonlara döner — ürün hiçbir zaman AI'ye takılı kalmaz.
 */

export interface ChatResult {
  text: string;
  model: string;
}

type Fetcher = typeof fetch;

export async function chat(
  system: string,
  user: string,
  opts: { maxTokens?: number; validate?: (t: string) => boolean; fetcher?: Fetcher; models?: string[]; key?: string } = {},
): Promise<ChatResult | null> {
  const key = opts.key ?? process.env.OPENROUTER_API_KEY;
  if (!key) return null;
  const models =
    opts.models ??
    (process.env.OPENROUTER_MODELS ||
      "qwen/qwen3-next-80b-a3b-instruct:free,google/gemma-4-31b-it:free,meta-llama/llama-3.3-70b-instruct:free")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  const f = opts.fetcher ?? fetch;
  for (const model of models) {
    try {
      const res = await f("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.APP_URL || "http://localhost:3900",
          "X-Title": "Yakinda",
        },
        body: JSON.stringify({
          model,
          max_tokens: opts.maxTokens ?? 600,
          temperature: 0.7,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
        signal: AbortSignal.timeout(45_000),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const text = cleanText(json.choices?.[0]?.message?.content ?? "");
      if (!text) continue;
      if (opts.validate && !opts.validate(text)) continue;
      return { text, model };
    } catch {
      // sıradaki modele geç
    }
  }
  return null;
}

export function cleanText(t: string): string {
  return t
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^["“”']+|["“”']+$/g, "")
    .trim();
}

const TR_HINTS = /[çğıöşüÇĞİÖŞÜ]|\b(ve|bir|için|teşekkür|çok|ederiz|bizi)\b/i;
export function looksTurkish(t: string): boolean {
  return TR_HINTS.test(t);
}

export function firstName(author: string): string {
  const n = author.trim().split(/\s+/)[0] ?? "";
  return n.replace(/[^\p{L}-]/gu, "");
}

// ---------------- Yorum cevabı ----------------

/** Olumsuz/nötr yorumlar (≤3 yıldız) asla otomatik onaylanmaz/yayınlanmaz. */
export function needsManualApproval(rating: number): boolean {
  return rating <= 3;
}

export function canAutoPublish(rating: number, opts: { autoReply: boolean; gbpConnected: boolean }): boolean {
  return !needsManualApproval(rating) && opts.autoReply && opts.gbpConnected;
}

const TONE_DESC: Record<Tone, string> = {
  samimi: "sıcak ve samimi, 'siz' diye hitap eden ama içten",
  resmi: "kibar, profesyonel ve resmi",
  enerjik: "neşeli ve enerjik (en fazla 1 emoji)",
};

export function templateReply(review: Pick<Review, "rating" | "author">, loc: Pick<Location, "name" | "signature" | "tone">): string {
  const name = firstName(review.author);
  const hi = name ? `${name} ${loc.tone === "resmi" ? "Hanım/Bey" : ""}`.trim() : "Değerli misafirimiz";
  const sig = loc.signature || `${loc.name} ekibi`;
  if (review.rating >= 5) {
    return `Merhaba ${hi}, güzel yorumunuz için çok teşekkür ederiz! Memnun kalmanıza gerçekten sevindik; sizi yeniden ağırlamayı dört gözle bekliyoruz. — ${sig}`;
  }
  if (review.rating === 4) {
    return `Merhaba ${hi}, değerlendirmeniz için teşekkür ederiz. Geri bildiriminizi dikkate alıyoruz; bir sonraki ziyaretinizde 5 yıldızı hak etmek için elimizden geleni yapacağız. — ${sig}`;
  }
  if (review.rating === 3) {
    return `Merhaba ${hi}, yorumunuz için teşekkür ederiz. Beklentinizi tam karşılayamadığımız için üzgünüz. Neyi daha iyi yapabileceğimizi duymak isteriz; bize doğrudan ulaşırsanız memnuniyetle ilgileniriz. — ${sig}`;
  }
  return `Merhaba ${hi}, yaşadığınız olumsuz deneyim için içtenlikle özür dileriz. Bu bizim standartlarımız değil. Konuyu bizzat incelemek ve telafi etmek isteriz; lütfen bizimle doğrudan iletişime geçin. — ${sig}`;
}

export async function draftReviewReply(
  review: Pick<Review, "rating" | "author" | "text">,
  loc: Pick<Location, "name" | "category" | "signature" | "tone">,
): Promise<{ text: string; model: string }> {
  const sig = loc.signature || `${loc.name} ekibi`;
  const system = [
    `Sen "${loc.name}" adlı ${loc.category ?? "yerel"} işletmesinin sahibi adına Google yorumlarına cevap yazıyorsun.`,
    `Ton: ${TONE_DESC[loc.tone]}.`,
    "Kurallar:",
    "- Sadece Türkçe yaz. 2-4 cümle, en fazla 450 karakter.",
    "- Yorumcuya yalnızca ilk adıyla hitap et.",
    "- Yorumdaki somut bir noktaya değin; genel kalıp cümlelerle yetinme.",
    "- Olumsuz yorumda: özür dile, sorumluluk al, doğrudan iletişime davet et. Tartışmaya girme.",
    "- Asla indirim, hediye veya para iadesi sözü verme. Telefon, link, e-posta yazma.",
    `- Cevabı şu imzayla bitir: — ${sig}`,
    "- Sadece cevap metnini yaz; açıklama, tırnak veya başlık ekleme.",
  ].join("\n");
  const user = `Puan: ${review.rating}/5\nYorumcu: ${review.author}\nYorum: ${review.text || "(metin yok, sadece puan)"}`;
  const r = await chat(system, user, {
    maxTokens: 400,
    validate: (t) => looksTurkish(t) && t.length >= 30 && t.length <= 700 && !/https?:\/\//.test(t),
  });
  if (r) return r;
  return { text: templateReply(review, { ...loc, signature: sig }), model: "sablon" };
}

// ---------------- Gönderiler ----------------

const SEASONS: Record<number, { theme: string; hook: string }> = {
  1: { theme: "Yeni yıl", hook: "Yeni yıla yeni bir başlangıçla girin" },
  2: { theme: "Sevgililer Günü", hook: "Sevdiklerinize özel bir an hediye edin" },
  3: { theme: "Bahar", hook: "Baharın ilk günlerinde yenilenme zamanı" },
  4: { theme: "Nisan", hook: "Havalar ısınırken sizi bekliyoruz" },
  5: { theme: "Anneler Günü", hook: "Anneler Günü'ne özel" },
  6: { theme: "Babalar Günü ve yaz", hook: "Yaza hazır mısınız?" },
  7: { theme: "Yaz", hook: "Sıcak yaz günlerinde serin bir mola" },
  8: { theme: "Yaz sonu", hook: "Tatil dönüşü kendinize iyi bakın" },
  9: { theme: "Okula dönüş", hook: "Yeni döneme hazırlık" },
  10: { theme: "Sonbahar", hook: "Sonbaharın tadını çıkarın" },
  11: { theme: "Kasım fırsatları", hook: "Kasım'a özel fırsatlar" },
  12: { theme: "Yılbaşı", hook: "Yılın son ayında sizinleyiz" },
};

export type PostDraft = Pick<Post, "kind" | "title" | "body" | "cta">;

/**
 * Özel ada bulunma eki: Siirt → Siirt'te, Kuaför → Kuaför'de, Ankara → Ankara'da.
 * Son ünlüye göre a/e uyumu, sert ünsüzle bitiyorsa (f s t k ç ş h p) d → t.
 * "-ki" ile: Siirt'teki, İstanbul'daki.
 */
export function locative(word: string, ki = false): string {
  const w = word.trim();
  const lower = w.toLocaleLowerCase("tr");
  const vowels = lower.match(/[aeıioöuü]/g);
  const last = vowels?.[vowels.length - 1] ?? "e";
  const back = "aıou".includes(last);
  const hard = /[fstkçşhp]$/.test(lower);
  return `${w}'${hard ? "t" : "d"}${back ? "a" : "e"}${ki ? "ki" : ""}`;
}

export function templatePosts(loc: Pick<Location, "name" | "category" | "city">, month: string): PostDraft[] {
  const m = Number(month.slice(5, 7)) || 1;
  const s = SEASONS[m];
  const cat = (loc.category ?? "hizmetlerimiz").toLocaleLowerCase("tr");
  return [
    {
      kind: "teklif",
      title: `${s.theme} için ${loc.name}`,
      body: `${s.hook}! ${loc.name} olarak ${loc.city} ve çevresinde ${cat} alanında en iyi hizmeti sunmak için buradayız. Randevunuzu şimdiden planlayın.`,
      cta: "Randevu al",
    },
    {
      kind: "guncelleme",
      title: "Sizden gelen yorumlar bizim gururumuz",
      body: `Bizi tercih eden herkese teşekkür ederiz. Deneyiminizi Google'da paylaşarak ${locative(loc.city, true)} komşularınızın doğru tercihi yapmasına yardımcı olabilirsiniz.`,
      cta: "Yorum yaz",
    },
    {
      kind: "guncelleme",
      title: "Neden bizi seçmelisiniz?",
      body: `Deneyimli ekibimiz, temiz ve konforlu ortamımız ve uygun fiyatlarımızla ${cat} ihtiyaçlarınız için güvenilir adresiniz. Çalışma saatlerimizi ve konumumuzu profilimizden inceleyebilirsiniz.`,
      cta: "Yol tarifi al",
    },
    {
      kind: "etkinlik",
      title: `${s.theme} haftası`,
      // İşletme adına ek getirilmez ("... Salonu'nda" gibi iyelikli adlarda kural karmaşık).
      body: `${loc.name} ekibi olarak bu ay sizi küçük sürprizlerle bekliyoruz. Detaylar için bize uğrayın veya arayın.`,
      cta: "Ara",
    },
  ];
}

export function parsePostsJson(text: string): PostDraft[] | null {
  const m = text.match(/\[[\s\S]*\]/);
  if (!m) return null;
  try {
    const arr = JSON.parse(m[0]) as Partial<PostDraft>[];
    if (!Array.isArray(arr)) return null;
    const out = arr
      .filter((p) => p && typeof p.title === "string" && typeof p.body === "string")
      .map((p) => ({
        kind: (["teklif", "guncelleme", "etkinlik"].includes(String(p.kind)) ? p.kind : "guncelleme") as PostDraft["kind"],
        title: String(p.title).slice(0, 80),
        body: String(p.body).slice(0, 1400),
        cta: String(p.cta ?? "Daha fazla bilgi").slice(0, 30),
      }));
    return out.length >= 4 ? out.slice(0, 4) : null;
  } catch {
    return null;
  }
}

export async function draftMonthlyPosts(
  loc: Pick<Location, "name" | "category" | "city" | "tone">,
  month: string,
): Promise<{ posts: PostDraft[]; model: string }> {
  const m = Number(month.slice(5, 7)) || 1;
  const system = [
    `Sen "${loc.name}" (${loc.category ?? "yerel işletme"}, ${loc.city}) için Google İşletme Profili gönderileri yazan bir pazarlamacısın.`,
    `Ton: ${TONE_DESC[loc.tone]}. Dil: Türkçe.`,
    `Bu ayın teması: ${SEASONS[m].theme}.`,
    "4 gönderi yaz: 1 teklif, 2 güncelleme, 1 etkinlik. Her gönderi 2-4 cümle, en fazla 600 karakter.",
    "Abartılı vaat, fiyat veya indirim oranı uydurma. Şehir adını doğal biçimde kullan (yerel SEO).",
    'Sadece JSON dizi döndür: [{"kind":"teklif|guncelleme|etkinlik","title":"...","body":"...","cta":"..."}]',
  ].join("\n");
  const r = await chat(system, `Ay: ${month}`, {
    maxTokens: 1400,
    validate: (t) => parsePostsJson(t) !== null && looksTurkish(t),
  });
  const parsed = r ? parsePostsJson(r.text) : null;
  if (r && parsed) return { posts: parsed, model: r.model };
  return { posts: templatePosts(loc, month), model: "sablon" };
}

// ---------------- Anahtar kelime önerisi ----------------

export function suggestKeywords(category: string | null, city: string): string[] {
  const base = (category ?? "").toLocaleLowerCase("tr").trim() || "işletme";
  const list = [base, `${city.toLocaleLowerCase("tr")} ${base}`, `en iyi ${base}`, `yakınımdaki ${base}`, `${base} fiyatları`];
  const extra: Record<string, string[]> = {
    kuaför: ["bayan kuaför", "saç boyama", "fön"],
    "diş kliniği": ["diş hekimi", "implant", "diş beyazlatma"],
    restoran: ["akşam yemeği", "kebapçı", "paket servis"],
    kafe: ["kahve", "kahvaltı", "çalışma kafesi"],
    "oto servis": ["oto tamir", "lastikçi", "yağ değişimi"],
    "spor salonu": ["fitness", "pilates", "kişisel antrenör"],
  };
  for (const [k, v] of Object.entries(extra)) if (base.includes(k)) list.push(...v);
  return [...new Set(list)].slice(0, 8);
}
