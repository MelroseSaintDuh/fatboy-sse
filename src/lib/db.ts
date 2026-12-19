import pg from "pg";

// Keep date and timestamp columns as strings so they match the TypeScript types.
// pg's default parsers return JS Date objects, which breaks date-only values and UTC slicing.
pg.types.setTypeParser(1082, (v: string) => v);
pg.types.setTypeParser(1184, (v: string) => new Date(v).toISOString());

const globalForDb = globalThis as unknown as { fbPool?: pg.Pool };

function createPool(): pg.Pool {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL is not configured.");
  // pg v8 turns sslmode=require into verify-full; Supabase's pooler uses a chain
  // that is not in the default trust store, so we strip it and set SSL explicitly.
  const connectionString = raw.replace(/([?&])sslmode=require\b/, "").replace(/\?$/, "");
  return new pg.Pool({
    connectionString,
    ssl: connectionString.includes("supabase") ? { rejectUnauthorized: false } : undefined,
    max: 3,
    idleTimeoutMillis: 15_000,
    connectionTimeoutMillis: 8_000,
    allowExitOnIdle: true,
  });
}

export function getPool(): pg.Pool {
  if (!globalForDb.fbPool) globalForDb.fbPool = createPool();
  return globalForDb.fbPool;
}

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<pg.QueryResult<T>> {
  return getPool().query<T>(text, params);
}

export async function one<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T | null> {
  const result = await query<T>(text, params);
  return result.rows[0] ?? null;
}

export async function withTransaction<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const value = await fn(client);
    await client.query("commit");
    return value;
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    client.release();
  }
}
