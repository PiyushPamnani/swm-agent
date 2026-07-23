import { Pool } from "pg";
import type { ConnectionOptions } from "node:tls";

export const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set to a Postgres connection string " +
      "(e.g. postgres://user:password@host:5432/dbname) — the server refuses " +
      "to start without it.",
  );
}

export const pgSsl: boolean | ConnectionOptions = DATABASE_URL.includes(
  "sslmode=disable",
)
  ? false
  : { rejectUnauthorized: false };

export const orderDb = new Pool({
  connectionString: DATABASE_URL,
  ssl: pgSsl,
  max: Number(process.env.PG_POOL_MAX ?? 3),
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 10_000,
});

export async function migrateOrderDb(): Promise<void> {
  await orderDb.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      customer_address TEXT,
      customer_phone TEXT NOT NULL,
      order_details JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await orderDb.query(`
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS thread_id TEXT
  `);
  await orderDb.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS orders_thread_id_key ON orders (thread_id)
    WHERE thread_id IS NOT NULL
  `);

  await orderDb.query(`
    CREATE TABLE IF NOT EXISTS thread_counters (
      resource_id TEXT PRIMARY KEY,
      counter INTEGER NOT NULL DEFAULT 0
    )
  `);

  await orderDb.query(`
    CREATE TABLE IF NOT EXISTS order_drafts (
      thread_id TEXT PRIMARY KEY,
      state JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await orderDb.query(`
      CREATE TABLE IF NOT EXISTS uploaded_images (
        id TEXT PRIMARY KEY,
        thread_id TEXT,
        cloudinary_public_id TEXT NOT NULL,
        url TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
  `);

  await orderDb.query(`
      ALTER TABLE uploaded_images ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;
  `);
}

export async function nextThreadNumber(resourceId: string): Promise<number> {
  const result = await orderDb.query<{ counter: number }>(
    `INSERT INTO thread_counters (resource_id, counter)
     VALUES ($1, 1)
     ON CONFLICT (resource_id)
     DO UPDATE SET counter = thread_counters.counter + 1
     RETURNING counter`,
    [resourceId],
  );
  return result.rows[0].counter;
}
