import type { Metadata } from "next";
import Link from "next/link";
import { COMPANY, LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Gizlilik ve Çerez Politikası" };

export default function GizlilikPage() {
  return (
    <LegalPage title="Gizlilik ve Çerez Politikası" updated="14 Aralık 2026">
      <p>
        Yakında, yalnızca hizmeti sunmak için gereken en az veriyi toplar. Kişisel verilerin işlenmesine ilişkin ayrıntılar için{" "}
        <Link href="/kvkk" className="text-brand-dark underline">
          KVKK Aydınlatma Metni
        </Link>
        &apos;ni inceleyin.
      </p>
      <h2>Çerezler</h2>
      <ul>
        <li>
          <b>yk_session</b> — zorunlu oturum çerezi. Giriş yaptığınızda oluşturulur, 30 gün geçerlidir, JavaScript ile okunamaz.
        </li>
        <li>
          <b>lang</b> — tercih ettiğiniz dili (TR/EN) hatırlar.
        </li>
      </ul>
      <p>Reklam veya üçüncü taraf takip çerezi kullanılmaz.</p>
      <h2>Robot doğrulaması</h2>
      <p>Ücretsiz taramada kötüye kullanımı önlemek için Cloudflare Turnstile kullanılabilir.</p>
      <h2>İletişim</h2>
      <p>{COMPANY.email}</p>
    </LegalPage>
  );
}
