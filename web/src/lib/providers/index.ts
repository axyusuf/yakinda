import { createDataForSeo } from "./dataforseo";
import { mockProvider } from "./mock";
import type { MapsProvider } from "./types";

// Yalnızca testlerin enjekte ettiği sağlayıcı saklanır; gerçek sağlayıcı her çağrıda ucuzca kurulur
// (geliştirmede modül yenilenince eski sürüm takılı kalmasın).
const slot = globalThis as unknown as { __yakindaMapsOverride?: MapsProvider };

export function getMaps(): MapsProvider {
  if (slot.__yakindaMapsOverride) return slot.__yakindaMapsOverride;
  const login = process.env.DATAFORSEO_LOGIN;
  const password = process.env.DATAFORSEO_PASSWORD;
  return login && password ? createDataForSeo(login, password) : mockProvider;
}

export function setMapsForTests(p: MapsProvider | undefined) {
  slot.__yakindaMapsOverride = p;
}

export type { MapsProvider, RankQuery, RawReview } from "./types";
