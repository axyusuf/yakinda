import type { ReactNode } from "react";

/**
 * Yasal metin iskeleti. [KÖŞELİ PARANTEZ] alanları yayından önce şirket bilgileriyle doldurulmalı
 * ve metinler bir hukukçuya kontrol ettirilmelidir.
 */
export const COMPANY = {
  name: "[Şirket unvanı / Ad Soyad]",
  address: "[Adres]",
  email: "[iletisim@alanadiniz.com]",
  mersis: "[MERSİS / Vergi no]",
};

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-muted">Son güncelleme: {updated}</p>
      <div className="mt-8 space-y-4 text-[15px] leading-relaxed text-ink/90 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc">
        {children}
      </div>
    </article>
  );
}
