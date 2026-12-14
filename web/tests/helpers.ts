import { JsonDb, setDbForTests } from "@/lib/db";
import { setMapsForTests } from "@/lib/providers";
import { mockProvider } from "@/lib/providers/mock";
import type { MapsProvider } from "@/lib/providers";
import type { Listing, User } from "@/lib/types";
import { hashPassword } from "@/lib/auth-core";

export function freshDb(provider: MapsProvider = mockProvider) {
  const db = new JsonDb();
  setDbForTests(db);
  setMapsForTests(provider);
  return db;
}

export const TARGET: Listing = {
  cid: "mock-target-1",
  place_id: null,
  title: "Yıldız Kuaför",
  category: "Kuaför",
  address: "Cumhuriyet Cd. No:5",
  lat: 37.9333,
  lng: 41.95,
  rating: 4.7,
  reviews: 120,
  photos: 25,
  phone: "0532 000 00 00",
  website: null,
  has_hours: true,
  is_claimed: true,
  snippet: null,
};

export async function makeUser(db: JsonDb, over: Partial<User> = {}): Promise<User> {
  return db.insert("users", {
    email: `u${Math.random().toString(36).slice(2)}@test.com`,
    name: "Test",
    password_hash: hashPassword("password123"),
    plan: "esnaf",
    trial_ends_at: new Date(Date.now() + 14 * 864e5).toISOString(),
    ...over,
  });
}
