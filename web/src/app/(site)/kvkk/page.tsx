import type { Metadata } from "next";
import { COMPANY, LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "KVKK Aydınlatma Metni" };

export default function KvkkPage() {
  return (
    <LegalPage title="KVKK Aydınlatma Metni" updated="14 Aralık 2026">
      <p>
        6698 sayılı Kişisel Verilerin Korunması Kanunu (&ldquo;KVKK&rdquo;) uyarınca, veri sorumlusu sıfatıyla {COMPANY.name} (&ldquo;Yakında&rdquo;)
        olarak kişisel verilerinizi aşağıda açıklanan kapsamda işliyoruz.
      </p>
      <h2>1. İşlenen kişisel veriler</h2>
      <ul>
        <li>Kimlik ve iletişim: ad soyad, e-posta adresi.</li>
        <li>Hesap güvenliği: şifrenizin geri döndürülemez özeti (şifrenin kendisi saklanmaz), oturum kayıtları.</li>
        <li>İşlem güvenliği: IP adresinin geri döndürülemez özeti (kötüye kullanım ve hız sınırı için).</li>
        <li>İşletme bilgileri: Google Haritalar&apos;da herkese açık işletme adı, adresi, puanı ve yorumları.</li>
      </ul>
      <h2>2. İşleme amaçları ve hukuki sebepler</h2>
      <ul>
        <li>Hizmetin sunulması ve sözleşmenin ifası (KVKK m.5/2-c).</li>
        <li>Bilgi güvenliğinin sağlanması ve kötüye kullanımın önlenmesi — meşru menfaat (m.5/2-f).</li>
        <li>Ücretsiz tarama raporunun e-postayla iletilmesi — talebiniz üzerine (m.5/2-c).</li>
        <li>Yasal yükümlülüklerin yerine getirilmesi (m.5/2-ç).</li>
      </ul>
      <h2>3. Aktarım</h2>
      <p>
        Hizmetin sunulabilmesi için veriler; barındırma (Vercel), veritabanı (Supabase), harita verisi (DataForSEO), yapay zeka metin üretimi
        (OpenRouter) ve e-posta gönderimi (Resend) hizmet sağlayıcılarına, yurt dışında bulunan sunucular üzerinden ve KVKK m.9&apos;daki usullere uygun
        olarak aktarılabilir. Yapay zeka sağlayıcılarına yalnızca herkese açık yorum metinleri ve işletme bilgileri gönderilir.
      </p>
      <h2>4. Saklama süresi</h2>
      <p>Hesap verileri hesabınız açık kaldığı sürece; hesap silindiğinde makul süre içinde silinir veya anonim hale getirilir.</p>
      <h2>5. Haklarınız (KVKK m.11)</h2>
      <p>
        Verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, düzeltme, silme, itiraz ve zararın giderilmesini talep etme haklarına
        sahipsiniz. Başvurularınızı {COMPANY.email} adresine iletebilirsiniz.
      </p>
      <p className="text-sm text-muted">
        Veri sorumlusu: {COMPANY.name} · {COMPANY.address} · {COMPANY.mersis}
      </p>
    </LegalPage>
  );
}
