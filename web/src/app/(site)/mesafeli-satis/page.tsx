import type { Metadata } from "next";
import { COMPANY, LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Mesafeli Satış Sözleşmesi" };

export default function MesafeliSatisPage() {
  return (
    <LegalPage title="Mesafeli Hizmet Sözleşmesi" updated="14 Aralık 2026">
      <h2>1. Taraflar</h2>
      <p>
        Hizmet sağlayıcı: {COMPANY.name}, {COMPANY.address}, {COMPANY.email}, {COMPANY.mersis}. Alıcı: Yakında&apos;ya kayıt olan ve ücretli plan
        satın alan kullanıcı.
      </p>
      <h2>2. Konu</h2>
      <p>
        Bu sözleşme, alıcının seçtiği abonelik planı kapsamında sunulan yazılım hizmetinin (Google Haritalar sıralama takibi, rakip analizi, yorum
        ve gönderi asistanı) koşullarını düzenler.
      </p>
      <h2>3. Ücret ve ödeme</h2>
      <p>Plan ücretleri fiyatlar sayfasında KDV dahil olarak gösterilir ve aylık peşin tahsil edilir. Abonelik her ay otomatik yenilenir.</p>
      <h2>4. Cayma hakkı ve iptal</h2>
      <p>
        Mesafeli Sözleşmeler Yönetmeliği m.15 uyarınca, alıcının onayıyla ifasına anında başlanan elektronik hizmetlerde cayma hakkı
        kullanılamaz. Alıcı aboneliğini dilediği zaman iptal edebilir; iptal, içinde bulunulan dönemin sonunda geçerli olur.
      </p>
      <h2>5. Hizmetin niteliği</h2>
      <p>
        Sıralama verileri, belirtilen konumlardan yapılan Google Haritalar aramalarına dayanır ve kişiselleştirme nedeniyle kullanıcı
        cihazlarında farklılık gösterebilir. Yakında belirli bir sıralama sonucunu garanti etmez.
      </p>
      <h2>6. Uyuşmazlık</h2>
      <p>Uyuşmazlıklarda Tüketici Hakem Heyetleri ve Tüketici Mahkemeleri yetkilidir.</p>
    </LegalPage>
  );
}
