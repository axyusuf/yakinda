import { en } from "./en";
import { tr, type Dict } from "./tr";

export type Locale = "tr" | "en";
export const LOCALES: Locale[] = ["tr", "en"];
export const LANG_COOKIE = "lang";

export function dictFor(locale: Locale): Dict {
  return locale === "en" ? en : (tr as unknown as Dict);
}

export function asLocale(v: string | undefined | null): Locale {
  return v === "en" ? "en" : "tr";
}

export type { Dict };
