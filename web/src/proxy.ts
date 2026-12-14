import { NextResponse, type NextRequest } from "next/server";

/**
 * Mobil uygulama (ve Expo web) API'yi "Authorization: Bearer" ile çağırır.
 * Kimlik bilgisi (çerez) taşımayan istekler için CORS açık; çerezli web oturumu aynı kökenden çalışır.
 */
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Authorization,Content-Type",
  "Access-Control-Max-Age": "86400",
};

export function proxy(req: NextRequest) {
  if (req.method === "OPTIONS") return new NextResponse(null, { status: 204, headers: CORS });
  const res = NextResponse.next();
  for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  return res;
}

export const config = {
  matcher: "/api/:path*",
};
