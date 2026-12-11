import { promises as fs } from "fs";
import path from "path";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import type { StoreData } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");
const KEY = "sf_store";

let pgReady = false;
let sqlClient: NeonQueryFunction<false, false> | null = null;

function hasDatabase() {
  return !!process.env.DATABASE_URL;
}

/** Shared Neon client + one-time DDL for all sf_kv readers/writers. */
export async function getKvSql() {
  if (!sqlClient) {
    sqlClient = neon(process.env.DATABASE_URL!);
  }
  if (!pgReady) {
    await sqlClient`
      CREATE TABLE IF NOT EXISTS sf_kv (
        key text PRIMARY KEY,
        value jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `;
    pgReady = true;
  }
  return sqlClient;
}

export async function loadRawStore(): Promise<StoreData | null> {
  if (hasDatabase()) {
    const sql = await getKvSql();
    const rows = await sql`SELECT value FROM sf_kv WHERE key = ${KEY} LIMIT 1`;
    if (!rows.length) return null;
    return rows[0].value as StoreData;
  }
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    return JSON.parse(raw) as StoreData;
  } catch {
    return null;
  }
}

export function friendlyStoreError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/EROFS|EACCES|ENOENT|read-only|EPERM/i.test(msg)) {
    return "Live login needs a database. In Vercel, add DATABASE_URL from Neon, then Redeploy. Without that, accounts cannot be saved.";
  }
  if (
    /too large|payload|statement_timeout|value too long|jsonb|out of memory|54000|53400/i.test(
      msg
    )
  ) {
    return "Database rejected a payload that was too large. Use a smaller cover photo (under 5MB) and try again.";
  }
  if (/postgres|neon|ECONN|authentication|connect|fetch failed|timeout/i.test(msg)) {
    return "Database connection failed. Check the Neon DATABASE_URL on Vercel, then Redeploy.";
  }
  return "The store could not be opened. Add DATABASE_URL on Vercel and Redeploy.";
}

export async function saveRawStore(data: StoreData): Promise<void> {
  if (hasDatabase()) {
    try {
      const sql = await getKvSql();
      // neon serializes plain objects into jsonb
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const value = data as any;
      await sql`
        INSERT INTO sf_kv (key, value, updated_at)
        VALUES (${KEY}, ${value}, now())
        ON CONFLICT (key) DO UPDATE
        SET value = EXCLUDED.value, updated_at = now()
      `;
    } catch (e) {
      throw new Error(friendlyStoreError(e));
    }
    return;
  }
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(STORE_PATH, JSON.stringify(data, null, 2), "utf8");
  } catch (e) {
    throw new Error(friendlyStoreError(e));
  }
}

export function persistenceMode(): "postgres" | "file" {
  return hasDatabase() ? "postgres" : "file";
}

/** Approx jsonb payload size (UTF-16 code units ≈ bytes for ASCII-heavy JSON). */
export function estimateStoreBytes(data: StoreData): number {
  try {
    return JSON.stringify(data).length;
  } catch {
    return -1;
  }
}
