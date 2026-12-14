import "server-only";
import { cookies } from "next/headers";
import { asLocale, dictFor, LANG_COOKIE, type Locale } from "./index";

export async function getLocale(): Promise<Locale> {
  return asLocale((await cookies()).get(LANG_COOKIE)?.value);
}

export async function getDict() {
  return dictFor(await getLocale());
}
