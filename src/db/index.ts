import "server-only";

import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool, type PoolConfig } from "pg";
import * as schema from "./schema";

type DatabaseInstance = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as typeof globalThis & {
  __cohabsPgPool?: Pool;
  __cohabsDrizzleDb?: DatabaseInstance;
};

const SSL_MODES_REQUIRING_TLS = new Set(["require", "verify-ca", "verify-full"]);

function parsePoolMax(): number {
  const parsed = Number.parseInt(process.env.DATABASE_POOL_MAX ?? "8", 10);
  if (Number.isFinite(parsed) && parsed > 0 && parsed <= 50) {
    return parsed;
  }
  return 8;
}

function createPoolConfig(rawUrl: string): PoolConfig {
  const url = new URL(rawUrl);
  const sslMode = url.searchParams.get("sslmode")?.toLowerCase();
  const caCert = process.env.DATABASE_CA_CERT;
  const needsSsl =
    Boolean(caCert) ||
    (sslMode !== undefined && SSL_MODES_REQUIRING_TLS.has(sslMode)) ||
    process.env.DATABASE_SSL === "true";

  const poolDefaults: Pick<
    PoolConfig,
    "max" | "idleTimeoutMillis" | "connectionTimeoutMillis"
  > = {
    max: parsePoolMax(),
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
  };

  if (!needsSsl) {
    return {
      ...poolDefaults,
      connectionString: rawUrl,
      ssl: false,
    };
  }

  // Strip sslmode so pg does not override our explicit ssl object.
  url.searchParams.delete("sslmode");

  return {
    ...poolDefaults,
    connectionString: url.toString(),
    ssl: caCert
      ? { rejectUnauthorized: true, ca: caCert }
      : { rejectUnauthorized: false },
  };
}

export function getPool(): Pool {
  if (globalForDb.__cohabsPgPool) {
    return globalForDb.__cohabsPgPool;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }

  const pool = new Pool(createPoolConfig(databaseUrl));
  pool.on("error", (err) => {
    console.error("PostgreSQL idle client error:", err);
  });

  // Always cache singleton pool across all environments (dev & production)
  // so DigitalOcean Managed Dev Postgres connection limits are never exhausted.
  globalForDb.__cohabsPgPool = pool;

  return pool;
}

export function getDb(): DatabaseInstance {
  if (!globalForDb.__cohabsDrizzleDb) {
    globalForDb.__cohabsDrizzleDb = drizzle(getPool(), { schema });
  }
  return globalForDb.__cohabsDrizzleDb;
}
