"use client";

import { createContext, useContext } from "react";
import { dictFor, type Dict, type Locale } from "./index";

const Ctx = createContext<Dict>(dictFor("tr"));

/** Sözlük istemcide import edilir; sunucudan yalnızca dil kodu gelir (fonksiyonlar serileştirilemez). */
export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <Ctx.Provider value={dictFor(locale)}>{children}</Ctx.Provider>;
}

export function useDict() {
  return useContext(Ctx);
}
