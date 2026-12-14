# Google Business Profile API — başvuru taslağı

Form: https://developers.google.com/my-business/content/prereqs

Formda istenenler:

- Google Cloud **proje numarası**
- Şirket adı ve web sitesi. Sitede ürünü anlatan açık bir sayfa olmalı: Yakında'nın landing sayfası bu iş için yeterli.
- Kullanım amacının açıklaması (aşağıda hazır)

Başvuru, Google Cloud projesinin sahibi olan hesapla yapılmalı. Web sitesindeki iletişim e-postasının, başvuruda kullanılan e-postayla aynı alan adından olması onay şansını artırır.

## "Use case" metni (İngilizce, forma yapıştırılır)

> Yakında is a local SEO tool for small businesses in Turkey (hair salons, clinics, restaurants, repair shops). Business owners connect the Google Business Profile they own or manage, and we help them keep it active and well-maintained:
>
> 1. **Review replies**: we fetch new reviews for the owner's own locations and draft a reply in Turkish. The owner reviews and approves every reply before it is posted. Replies to negative reviews (1–3 stars) are never posted automatically.
> 2. **Local posts**: we prepare up to four update/offer/event posts per month, which the owner edits and approves before publishing.
> 3. **Profile completeness**: we read the location's categories, hours, description and photos count to show a checklist of missing information.
>
> We only access locations that the signed-in user owns or manages, via OAuth with the business.manage scope. We do not scrape, sell or share profile data, and we do not post anything without the owner's approval. Expected volume: a few hundred locations in the first year, each with under 50 API calls per day.

## Onay geldikten sonra

- OAuth istemcisi açılır (kapsam: `https://www.googleapis.com/auth/business.manage`).
- Uygulamada "Google'a bağlan" düğmesi eklenir. Taslak sağlayıcı katmanı `web/src/lib/providers/` altında hazır, yeni dosya olarak `gbp.ts` yazılacak.
- 4–5 yıldızlı yorumlar için isteğe bağlı otomatik cevap açılır. `canAutoPublish` kuralı hazır: olumsuz yorum hiçbir zaman otomatik yayınlanmaz.
