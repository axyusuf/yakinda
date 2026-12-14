// Web API'nin döndürdüğü biçimler (yalnızca mobilin kullandığı alanlar).

export type Plan = "free" | "esnaf" | "pro" | "ajans";

export interface User {
  id: string;
  email: string;
  name: string;
  plan: Plan;
  trial: boolean;
  trial_ends_at: string | null;
  limits: { locations: number; keywordsPerLocation: number; maxGrid: number; manualScansPerMonth: number; priceTry: number };
  is_admin: boolean;
}

export interface Listing {
  cid: string;
  title: string;
  category?: string | null;
  address?: string | null;
  rating?: number | null;
  reviews?: number | null;
}

export interface CompetitorStat {
  cid: string;
  title: string;
  rating: number | null;
  reviews: number | null;
  top3: number;
  seen: number;
  avg_rank: number;
}

export interface Scan {
  id: string;
  keyword: string;
  grid_size: number;
  radius_km: number;
  status: "queued" | "running" | "pending" | "done" | "failed";
  avg_rank: number | null;
  top3_pct: number | null;
  found_pct: number | null;
  competitors: CompetitorStat[];
  created_at: string;
  finished_at: string | null;
  target: Listing;
}

export interface Location {
  id: string;
  name: string;
  category: string | null;
  address: string | null;
  city: string;
  listing: Listing;
  grid_size: number;
  radius_km: number;
}

export interface LocationSummary {
  location: Location;
  latest: Scan | null;
  pendingReviews: number;
}

export interface TrendPoint {
  at: string;
  avg_rank: number;
  top3_pct: number | null;
}

export interface KeywordRow {
  keyword: { id: string; text: string };
  latest: Scan | null;
  running: Scan | null;
  trend: TrendPoint[];
}

export interface LocationDetail {
  location: Location;
  keywords: KeywordRow[];
  competitors: CompetitorStat[];
  latestScanId: string | null;
  profile: { score: number };
}

export interface ScanPoint {
  idx: number;
  row: number;
  col: number;
  rank: number | null;
  top: { title: string; rating?: number | null; reviews?: number | null }[];
  status: "pending" | "done";
}

export interface ScanView {
  scan: Scan;
  points: ScanPoint[];
}

export type ReviewStatus = "new" | "draft" | "approved" | "published" | "skipped";

export interface Review {
  id: string;
  author: string;
  rating: number;
  text: string;
  published_at: string | null;
  owner_answer: string | null;
  status: ReviewStatus;
  draft_text: string | null;
  draft_model: string | null;
  needs_attention: boolean;
}

export interface ReviewsResponse {
  items: Review[];
  syncing: boolean;
  synced_at: string | null;
  google_url: string;
}

export interface Post {
  id: string;
  month: string;
  scheduled_for: string;
  kind: "teklif" | "guncelleme" | "etkinlik";
  title: string;
  body: string;
  cta: string;
  status: "draft" | "scheduled" | "published";
}
