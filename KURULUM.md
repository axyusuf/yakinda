# Yakında — Kurulum ve yayın notları

## 1. Hemen dene (anahtar gerekmez)

```bash
cd web
npm install
npm run dev
```

Uygulama http://localhost:3900 adresinde açılır. Anahtar yoksa her şey **demo modunda** çalışır:

- Harita sıraları gerçekçi ama örnektir (mock).
- Yorum cevapları ve gönderiler Türkçe şablonlarla yazılır.
- E-postalar gönderilmez, yönetici sayfasındaki "Giden kutusu"na düşer.
- Veriler `web/.data/yakinda.json` dosyasında tutulur. Sıfırlamak için bu dosyayı silmen yeterli.

Yönetici sayfasını görmek için `web/.env.local` içine `ADMIN_EMAILS=senin@epostan.com` yaz ve o e-postayla kayıt ol.

## 2. Gerçek veriye geçiş (sırayla)

| Adım | Ne yapılır | Nereye yazılır |
|---|---|---|
| 1. Supabase | Yeni proje aç (rezerve projeleri kullanma). SQL Editor'de `web/supabase/migrations/0001_init.sql` dosyasını çalıştır. | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |
| 2. DataForSEO | dataforseo.com'da hesap aç (deneme kredisi var). Login ve şifre API ekranından alınır. | `DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD` |
| 3. Ölçüm | `npm run olcum`: Siirt ve İstanbul'da 7×7 gerçek tarama yapar (~$0,60). Gerçek maliyeti ve süreyi yazar. Birkaç noktayı Google Haritalar'da elle karşılaştır. | — |
| 4. OpenRouter | Ücretsiz anahtar al. `npm run smoke` ile Türkçe cevabı test et. | `OPENROUTER_API_KEY` |
| 5. Gizli anahtarlar | İki uzun rastgele değer üret (`openssl rand -base64 32`). | `SESSION_SECRET`, `WORKER_SECRET` |
| 6. Turnstile | Cloudflare'da ücretsiz site anahtarı al. | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` |
| 7. Resend | Hesap aç ve alan adını doğrula. | `RESEND_API_KEY`, `MAIL_FROM` |
| 8. MapTiler | Ücretsiz harita anahtarı al (üretimde OSM karoları kullanılmaz). | `NEXT_PUBLIC_MAPTILER_KEY` |

Anahtarlar yalnızca `web/.env.local` dosyasına (ve Vercel ortam değişkenlerine) yazılır. Bu dosya git'e girmez.

## 3. Yayın (Vercel)

1. `vercel login`, ardından `web/` klasöründe `vercel` komutunu çalıştır. Ortam değişkenlerini Vercel paneline gir.
2. Supabase SQL Editor'de `web/supabase/migrations/0002_worker_cron.sql` dosyasını aç. `<APP_URL>` ve `<WORKER_SECRET>` yerlerini doldurup çalıştır: worker her 5 dakikada bir çalışır.
3. Varsayılan bütçe tavanı `MAX_MONTHLY_API_USD=20`. Aşılınca taramalar durur ve yöneticiye e-posta gider.

## 4. Google Business Profile API başvurusu

Yorumları tek tıkla yayınlamak ve gönderileri otomatik paylaşmak için Google onayı gerekir. Onay yaklaşık 14 gün sürer.

1. Google Cloud'da bir proje aç.
2. Başvuru formunu doldur: https://developers.google.com/my-business/content/prereqs
3. Form için hazır metin: [docs/gbp-api-basvuru.md](docs/gbp-api-basvuru.md)

Onay gelene kadar uygulama kopyala-yapıştır akışıyla çalışır: "Kopyala" ve ardından "Google'da aç".

## 5. Mobil uygulama

```powershell
cd mobile
. .\scripts\dev-env.ps1      # Node 22 (proje içi .tools\node veya %USERPROFILE%\.tools\node22)
npm install
npm run web                  # tarayıcıda önizleme, http://localhost:8088
```

- **Telefonda (Expo Go):** `EXPO-GO-BASLAT.bat` dosyasını çalıştır. Cloudflared tüneli açılır ve QR kodu gösterilir.
- **Sunucu adresi:** telefon `localhost`'a ulaşamaz. Giriş ekranındaki **Sunucu → Değiştir** alanına yayındaki web adresini yaz. Bunun yerine `.env` dosyasında `EXPO_PUBLIC_API_URL` de kullanılabilir.
- **Mağaza derlemesi:** önce `eas login`, sonra `eas build -p android --profile preview` (APK). Paket adı `com.axyusuf.yakinda`.

## 6. Ödeme

MVP'de plan, yönetici sayfasından elle atanır. Yeni kullanıcılar 14 günlük "Esnaf" denemesiyle başlar.

| Plan | Fiyat | İçerik |
|---|---|---|
| Esnaf | ₺349/ay | 1 konum, 5 kelime, 7×7 |
| Pro | ₺749/ay | 1 konum, 15 kelime, 9×9 |
| Ajans | ₺2.499/ay | 10 konum |

Ödeme sağlayıcısı (TL için iyzico, global için Lemon Squeezy veya Paddle) yayın aşamasında bağlanacak.
