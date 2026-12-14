import { profileScore } from "./profile-score";
import type { Scan, ScanPoint } from "./types";

/** Dışarı verilen tarama görünümü: IP özeti ve e-posta gibi iç alanlar çıkarılır. */
export function publicScanView(scan: Scan, points: ScanPoint[]) {
  const { ip_hash: _ip, lead_email: _mail, ...rest } = scan;
  void _ip;
  void _mail;
  return {
    scan: rest,
    points: points.map((p) => ({ idx: p.idx, row: p.row, col: p.col, lat: p.lat, lng: p.lng, rank: p.rank, top: p.top.slice(0, 3), status: p.status })),
    profile: profileScore(scan.target),
  };
}

export type ScanView = ReturnType<typeof publicScanView>;
