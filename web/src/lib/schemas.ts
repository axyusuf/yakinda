import { z } from "zod";

const optStr = (max: number) => z.string().max(max).nullish();

export const listingSchema = z.object({
  cid: z.string().min(1).max(120),
  place_id: optStr(200),
  title: z.string().min(1).max(200),
  category: optStr(120),
  address: optStr(300),
  lat: z.number().min(-85).max(85),
  lng: z.number().min(-180).max(180),
  rating: z.number().min(0).max(5).nullish(),
  reviews: z.number().int().min(0).nullish(),
  photos: z.number().int().min(0).nullish(),
  phone: optStr(60),
  website: optStr(300),
  has_hours: z.boolean().nullish(),
  is_claimed: z.boolean().nullish(),
  snippet: optStr(500),
});

export const keywordText = z.string().trim().min(2, "Anahtar kelime en az 2 karakter").max(80);
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(200)
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Geçerli bir e-posta girin");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Ad en az 2 karakter").max(80),
  email: emailSchema,
  password: z.string().min(8, "Şifre en az 8 karakter").max(200),
  client: z.enum(["web", "mobile"]).optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(200),
  client: z.enum(["web", "mobile"]).optional(),
});

export const publicScanSchema = z.object({
  listing: listingSchema,
  keyword: keywordText,
  city: z.string().max(60).optional(),
  email: emailSchema.optional().or(z.literal("")),
  turnstileToken: z.string().max(4000).optional(),
});

export const createLocationSchema = z.object({
  listing: listingSchema,
  city: z.string().trim().min(2).max(60),
  keywords: z.array(keywordText).max(15),
});

export const patchLocationSchema = z.object({
  tone: z.enum(["samimi", "resmi", "enerjik"]).optional(),
  signature: z.string().trim().max(80).optional(),
  grid_size: z.union([z.literal(3), z.literal(5), z.literal(7), z.literal(9)]).optional(),
  radius_km: z.number().min(0.5).max(5).optional(),
});

export const patchReviewSchema = z.object({
  status: z.enum(["draft", "approved", "published", "skipped"]).optional(),
  draft_text: z.string().trim().min(1).max(1500).optional(),
});

export const patchPostSchema = z.object({
  status: z.enum(["draft", "scheduled", "published"]).optional(),
  title: z.string().trim().min(1).max(80).optional(),
  body: z.string().trim().min(1).max(1500).optional(),
  cta: z.string().trim().max(30).optional(),
});

export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Ay biçimi YYYY-AA olmalı");
