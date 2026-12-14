import type { Listing } from "../types";

export interface RankQuery {
  keyword: string;
  lat: number;
  lng: number;
  zoom: number;
  /** Yalnızca mock sağlayıcı kullanır: hedef işletmeyi sahte sonuç havuzuna koymak için. */
  hint?: Listing;
}

export interface RawReview {
  source_id: string;
  author: string;
  rating: number;
  text: string;
  published_at: string | null;
  owner_answer: string | null;
}

export interface MapsProvider {
  readonly name: "dataforseo" | "mock";
  /** İşletme bul (ad + bölge merkezi). */
  search(query: string, lat: number, lng: number): Promise<{ items: Listing[]; costUsd: number }>;
  /** Tek nokta, anlık sonuç (pahalı kuyruk). */
  rankAt(q: RankQuery): Promise<{ items: Listing[]; costUsd: number }>;
  /** Çok nokta, standart kuyruk (ucuz, ~45 dk). */
  postRankTasks(qs: RankQuery[]): Promise<{ taskIds: string[]; costUsd: number }>;
  getRankTask(taskId: string): Promise<{ ready: boolean; items: Listing[] }>;
  postReviewsTask(target: Listing): Promise<{ taskId: string; costUsd: number }>;
  getReviewsTask(taskId: string): Promise<{ ready: boolean; items: RawReview[] }>;
}
