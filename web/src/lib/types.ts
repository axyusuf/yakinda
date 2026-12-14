export type Plan = "free" | "esnaf" | "pro" | "ajans";
export type Tone = "samimi" | "resmi" | "enerjik";

export interface User {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  plan: Plan;
  trial_ends_at: string | null;
  created_at: string;
}

export interface Session {
  id: string; // sha256(token)
  user_id: string;
  kind: "web" | "mobile";
  expires_at: string;
  created_at: string;
}

/** Bir işletmenin harita sonucundaki kaydı (sağlayıcıdan bağımsız). */
export interface Listing {
  cid: string;
  place_id?: string | null;
  title: string;
  category?: string | null;
  address?: string | null;
  lat: number;
  lng: number;
  rating?: number | null;
  reviews?: number | null;
  photos?: number | null;
  phone?: string | null;
  website?: string | null;
  has_hours?: boolean | null;
  is_claimed?: boolean | null;
  snippet?: string | null;
}

export interface Location {
  id: string;
  user_id: string;
  cid: string;
  place_id: string | null;
  name: string;
  category: string | null;
  address: string | null;
  city: string;
  lat: number;
  lng: number;
  listing: Listing;
  tone: Tone;
  signature: string;
  grid_size: number;
  radius_km: number;
  checklist: Record<string, boolean>;
  reviews_task_id: string | null;
  reviews_synced_at: string | null;
  created_at: string;
}

export interface Keyword {
  id: string;
  location_id: string;
  user_id: string;
  text: string;
  created_at: string;
}

export type ScanStatus = "queued" | "running" | "pending" | "done" | "failed";

export interface CompetitorStat {
  cid: string;
  title: string;
  rating: number | null;
  reviews: number | null;
  top3: number; // ilk 3'te göründüğü nokta sayısı
  seen: number; // ilk 20'de göründüğü nokta sayısı
  avg_rank: number;
}

export interface Scan {
  id: string;
  user_id: string | null;
  location_id: string | null;
  keyword: string;
  grid_size: number;
  radius_km: number;
  zoom: number;
  center_lat: number;
  center_lng: number;
  target_cid: string;
  target: Listing;
  status: ScanStatus;
  mode: "live" | "standard";
  is_public: boolean;
  lead_email: string | null;
  ip_hash: string | null;
  avg_rank: number | null;
  top3_pct: number | null;
  found_pct: number | null;
  competitors: CompetitorStat[];
  cost_usd: number;
  error: string | null;
  created_at: string;
  finished_at: string | null;
}

export interface TopEntry {
  cid: string;
  title: string;
  rating: number | null;
  reviews: number | null;
}

export interface ScanPoint {
  id: string;
  scan_id: string;
  idx: number;
  row: number;
  col: number;
  lat: number;
  lng: number;
  rank: number | null; // null = ilk 20'de yok
  top: TopEntry[];
  task_id: string | null;
  status: "pending" | "done";
}

export type ReviewStatus = "new" | "draft" | "approved" | "published" | "skipped";

export interface Review {
  id: string;
  location_id: string;
  user_id: string;
  source_id: string;
  author: string;
  rating: number;
  text: string;
  published_at: string | null;
  owner_answer: string | null;
  status: ReviewStatus;
  draft_text: string | null;
  draft_model: string | null;
  created_at: string;
}

export type PostStatus = "draft" | "scheduled" | "published";

export interface Post {
  id: string;
  location_id: string;
  user_id: string;
  month: string; // YYYY-MM
  scheduled_for: string; // YYYY-MM-DD
  kind: "teklif" | "guncelleme" | "etkinlik";
  title: string;
  body: string;
  cta: string;
  status: PostStatus;
  model: string | null;
  created_at: string;
}

export interface UsageRow {
  id: string;
  month: string;
  day: string;
  user_id: string | null;
  kind: "maps_live" | "maps_task" | "reviews" | "search" | "ai";
  calls: number;
  cost_usd: number;
  created_at: string;
}

export interface EventRow {
  id: string;
  kind: "free_scan" | "search" | "login_fail" | "register" | "budget_alert";
  day: string;
  key: string; // ip hash veya e-posta
  created_at: string;
}

export interface OutboxRow {
  id: string;
  to: string;
  subject: string;
  html: string;
  created_at: string;
}

export interface Tables {
  users: User;
  sessions: Session;
  locations: Location;
  keywords: Keyword;
  scans: Scan;
  scan_points: ScanPoint;
  reviews: Review;
  posts: Post;
  usage: UsageRow;
  events: EventRow;
  outbox: OutboxRow;
}

export type TableName = keyof Tables;
