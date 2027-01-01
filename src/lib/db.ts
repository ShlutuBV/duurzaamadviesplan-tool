import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { MIGRATIONS } from "./migrations";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
const cache = globalThis as unknown as {
  dbPool?: pg.Pool;
  dbLocal?: Promise<PGlite>;
  dbReady?: Promise<void>;
};

async function applyMigrations(run: (sqlText: string) => Promise<void>, applied: Set<string>, mark: (name: string) => Promise<void>) {
  for (const migration of MIGRATIONS) {
    if (applied.has(migration.name)) continue;
    await run(migration.sql);
    await mark(migration.name);
    applied.add(migration.name);
  }
}

async function ensurePostgresSchema(pool: pg.Pool): Promise<void> {
  await pool.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await pool.query<{ name: string }>("select name from schema_migrations")).rows.map((row) => row.name));
  await applyMigrations(
    async (sqlText) => {
      await pool.query(sqlText);
    },
    done,
    async (name) => {
      await pool.query("insert into schema_migrations (name) values ($1) on conflict do nothing", [name]);
    },
  );
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl !== "") {
    cache.dbPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    cache.dbReady ??= ensurePostgresSchema(cache.dbPool).catch((error: unknown) => {
      cache.dbReady = undefined;
      throw error;
    });
    await cache.dbReady;
    return (await cache.dbPool.query(text, params)).rows as T[];
  }
  const building =
    process.env.npm_lifecycle_event === "build" ||
    process.env.NEXT_PHASE === "phase-production-build";
  if (published && !building) {
    throw new Error("DATABASE_URL is not set: declare the database in cursor-app.json and publish again");
  }
  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined;
    throw error;
  });
  return (await (await cache.dbLocal).query<T>(text, params)).rows;
}

export async function closeDb(): Promise<void> {
  if (cache.dbPool) {
    await cache.dbPool.end();
    cache.dbPool = undefined;
  }
  cache.dbReady = undefined;
  if (cache.dbLocal) {
    const db = await cache.dbLocal.catch(() => null);
    cache.dbLocal = undefined;
    await db?.close().catch(() => undefined);
  }
}

async function startLocal(): Promise<PGlite> {
  const dataDir = process.env.NODE_ENV === "production" ? "/tmp/dap-pglite" : ".pglite";
  const db = new PGlite(dataDir);
  try {
    await db.exec("create table if not exists schema_migrations (name text primary key)");
    const done = new Set(
      (await db.query<{ name: string }>("select name from schema_migrations")).rows.map((r) => r.name),
    );
    await applyMigrations(
      async (sqlText) => {
        await db.exec(sqlText);
      },
      done,
      async (name) => {
        await db.query("insert into schema_migrations (name) values ($1)", [name]);
      },
    );
    return db;
  } catch (error) {
    await db.close().catch(() => undefined);
    throw error;
  }
}
