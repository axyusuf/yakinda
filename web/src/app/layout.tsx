import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n/client";
import { getLocale } from "@/lib/i18n/server";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "Yakında — Google Haritalar'da kaçıncısın?", template: "%s · Yakında" },
  description:
    "Yerel işletmeler için Google Haritalar sıralama takibi, rakip analizi, Türkçe yapay zeka yorum cevapları ve hazır İşletme Profili gönderileri.",
  applicationName: "Yakında",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <I18nProvider locale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
