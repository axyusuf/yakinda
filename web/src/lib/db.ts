import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { TableName, Tables } from "./types";

/**
 * Küçük tablo istemcisi: yalnızca eşitlik filtresi + sıralama + limit.
 * İki uygulaması var: Supabase (üretim) ve JSON dosyası (anahtarsız yerel geliştirme / demo).
 * Tüm erişim sunucu tarafında; Supabase'de tablolar RLS ile istemcilere tamamen kapalı.
 */
export interface ListOpts<T> {
  order?: keyof T & string;
  desc?: boolean;
  limit?: number;
}

type Row<K extends TableName> = Tables[K];
type NewRow<K extends TableName> = Omit<Row<K>, "id" | "created_at"> & {
  id?: string;
  created_at?: string;
};

export interface Db {
  list<K extends TableName>(t: K, where?: Partial<Row<K>>, opts?: ListOpts<Row<K>>): Promise<Row<K>[]>;
  get<K extends TableName>(t: K, id: string): Promise<Row<K> | null>;
  first<K extends TableName>(t: K, where: Partial<Row<K>>, opts?: ListOpts<Row<K>>): Promise<Row<K> | null>;
  insert<K extends TableName>(t: K, row: NewRow<K>): Promise<Row<K>>;
  insertMany<K extends TableName>(t: K, rows: NewRow<K>[]): Promise<Row<K>[]>;
  update<K extends TableName>(t: K, id: string, patch: Partial<Row<K>>): Promise<Row<K> | null>;
  remove<K extends TableName>(t: K, id: string): Promise<void>;
  removeWhere<K extends TableName>(t: K, where: Partial<Row<K>>): Promise<void>;
  count<K extends TableName>(t: K, where?: Partial<Row<K>>): Promise<number>;
}

const TABLES: TableName[] = [
  "users",
  "sessions",
  "locations",
  "keywords",
  "scans",
  "scan_points",
  "reviews",
  "posts",
  "usage",
  "events",
  "outbox",
];

type Data = { [K in TableName]: Row<K>[] };

function emptyData(): Data {
  const d = {} as Record<string, unknown[]>;
  for (const t of TABLES) d[t] = [];
  return d as Data;
}

function matches<T>(row: T, where?: Partial<T>): boolean {
  if (!where) return true;
  for (const [k, v] of Object.entries(where)) {
    if (v === undefined) continue;
    if ((row as Record<string, unknown>)[k] !== v) return false;
  }
  return true;
}

function sortRows<T>(rows: T[], opts?: ListOpts<T>): T[] {
  let out = rows;
  if (opts?.order) {
    const key = opts.order;
    const dir = opts.desc ? -1 : 1;
    out = [...rows].sort((a, b) => {
      const av = a[key] as unknown as string | number | null;
      const bv = b[key] as unknown as string | number | null;
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      return av < bv ? -dir : dir;
    });
  }
  if (opts?.limit) out = out.slice(0, opts.limit);
  return out;
}

/** JSON tabanlı depo. load/save verilmezse yalnızca bellekte tutar (testler için). */
export class JsonDb implements Db {
  private mem: Data = emptyData();
  constructor(
    private readonly loadFn?: () => Data,
    private readonly saveFn?: (d: Data) => void,
  ) {}

  private read(): Data {
    if (this.loadFn) this.mem = this.loadFn();
    return this.mem;
  }
  private write(d: Data) {
    this.mem = d;
    this.saveFn?.(d);
  }
  private clone<T>(v: T): T {
    return v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T);
  }

  async list<K extends TableName>(t: K, where?: Partial<Row<K>>, opts?: ListOpts<Row<K>>) {
    const rows = (this.read()[t] as Row<K>[]).filter((r) => matches(r, where));
    return this.clone(sortRows(rows, opts));
  }
  async get<K extends TableName>(t: K, id: string) {
    const r = (this.read()[t] as Row<K>[]).find((x) => (x as { id: string }).id === id);
    return r ? this.clone(r) : null;
  }
  async first<K extends TableName>(t: K, where: Partial<Row<K>>, opts?: ListOpts<Row<K>>) {
    const rows = await this.list(t, where, { ...opts, limit: 1 });
    return rows[0] ?? null;
  }
  async insert<K extends TableName>(t: K, row: NewRow<K>) {
    const [r] = await this.insertMany(t, [row]);
    return r;
  }
  async insertMany<K extends TableName>(t: K, rows: NewRow<K>[]) {
    const d = this.read();
    const now = new Date().toISOString();
    const created = rows.map(
      (r) => ({ ...this.clone(r), id: r.id ?? randomUUID(), created_at: r.created_at ?? now }) as Row<K>,
    );
    (d[t] as Row<K>[]).push(...created);
    this.write(d);
    return this.clone(created);
  }
  async update<K extends TableName>(t: K, id: string, patch: Partial<Row<K>>) {
    const d = this.read();
    const arr = d[t] as Row<K>[];
    const i = arr.findIndex((x) => (x as { id: string }).id === id);
    if (i < 0) return null;
    const clean = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
    arr[i] = { ...arr[i], ...this.clone(clean), id } as Row<K>;
    this.write(d);
    return this.clone(arr[i]);
  }
  async remove<K extends TableName>(t: K, id: string) {
    const d = this.read();
    (d as Record<string, unknown[]>)[t] = (d[t] as Row<K>[]).filter((x) => (x as { id: string }).id !== id);
    this.write(d);
  }
  async removeWhere<K extends TableName>(t: K, where: Partial<Row<K>>) {
    const d = this.read();
    (d as Record<string, unknown[]>)[t] = (d[t] as Row<K>[]).filter((x) => !matches(x, where));
    this.write(d);
  }
  async count<K extends TableName>(t: K, where?: Partial<Row<K>>) {
    return (this.read()[t] as Row<K>[]).filter((r) => matches(r, where)).length;
  }
}

function fileDb(dir: string): JsonDb {
  const file = path.join(dir, "yakinda.json");
  return new JsonDb(
    () => {
      try {
        const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as Partial<Data>;
        return { ...emptyData(), ...parsed } as Data;
      } catch {
        return emptyData();
      }
    },
    (d) => {
      fs.mkdirSync(dir, { recursive: true });
      const tmp = `${file}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(d));
      try {
        fs.renameSync(tmp, file);
      } catch {
        // Windows'ta hedef dosya kilitliyse doğrudan yaz.
        fs.writeFileSync(file, JSON.stringify(d));
      }
    },
  );
}

class SupabaseDb implements Db {
  constructor(private readonly sb: SupabaseClient) {}

  private fail(op: string, t: string, error: { message: string } | null): never {
    throw new Error(`DB ${op} ${t}: ${error?.message ?? "bilinmeyen hata"}`);
  }

  async list<K extends TableName>(t: K, where?: Partial<Row<K>>, opts?: ListOpts<Row<K>>) {
    let q = this.sb.from(t).select("*");
    for (const [k, v] of Object.entries(where ?? {})) {
      if (v === undefined) continue;
      q = v === null ? q.is(k, null) : q.eq(k, v as string | number | boolean);
    }
    if (opts?.order) q = q.order(opts.order, { ascending: !opts.desc, nullsFirst: false });
    if (opts?.limit) q = q.limit(opts.limit);
    const { data, error } = await q;
    if (error) this.fail("list", t, error);
    return (data ?? []) as Row<K>[];
  }
  async get<K extends TableName>(t: K, id: string) {
    const { data, error } = await this.sb.from(t).select("*").eq("id", id).maybeSingle();
    if (error) this.fail("get", t, error);
    return (data ?? null) as Row<K> | null;
  }
  async first<K extends TableName>(t: K, where: Partial<Row<K>>, opts?: ListOpts<Row<K>>) {
    const rows = await this.list(t, where, { ...opts, limit: 1 });
    return rows[0] ?? null;
  }
  async insert<K extends TableName>(t: K, row: NewRow<K>) {
    const [r] = await this.insertMany(t, [row]);
    return r;
  }
  async insertMany<K extends TableName>(t: K, rows: NewRow<K>[]) {
    if (rows.length === 0) return [];
    const { data, error } = await this.sb.from(t).insert(rows).select("*");
    if (error) this.fail("insert", t, error);
    return (data ?? []) as Row<K>[];
  }
  async update<K extends TableName>(t: K, id: string, patch: Partial<Row<K>>) {
    const clean = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
    const { data, error } = await this.sb.from(t).update(clean).eq("id", id).select("*").maybeSingle();
    if (error) this.fail("update", t, error);
    return (data ?? null) as Row<K> | null;
  }
  async remove<K extends TableName>(t: K, id: string) {
    const { error } = await this.sb.from(t).delete().eq("id", id);
    if (error) this.fail("remove", t, error);
  }
  async removeWhere<K extends TableName>(t: K, where: Partial<Row<K>>) {
    const entries = Object.entries(where).filter(([, v]) => v !== undefined);
    if (entries.length === 0) throw new Error("removeWhere: boş filtre reddedildi");
    let q = this.sb.from(t).delete();
    for (const [k, v] of entries) q = v === null ? q.is(k, null) : q.eq(k, v as string | number | boolean);
    const { error } = await q;
    if (error) this.fail("removeWhere", t, error);
  }
  async count<K extends TableName>(t: K, where?: Partial<Row<K>>) {
    let q = this.sb.from(t).select("id", { count: "exact", head: true });
    for (const [k, v] of Object.entries(where ?? {})) {
      if (v === undefined) continue;
      q = v === null ? q.is(k, null) : q.eq(k, v as string | number | boolean);
    }
    const { count, error } = await q;
    if (error) this.fail("count", t, error);
    return count ?? 0;
  }
}

const slot = globalThis as unknown as { __yakindaDb?: Db };

export function getDb(): Db {
  if (slot.__yakindaDb) return slot.__yakindaDb;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  slot.__yakindaDb =
    url && key
      ? new SupabaseDb(createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }))
      : fileDb(process.env.YAKINDA_DATA_DIR || path.join(process.cwd(), ".data"));
  return slot.__yakindaDb;
}

/** Testlerde bellek içi depo enjekte etmek için. */
export function setDbForTests(db: Db | undefined) {
  slot.__yakindaDb = db;
}
