import "server-only";

import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool, type PoolConfig } from "pg";
import * as schema from "./schema";

type DatabaseInstance = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as typeof globalThis & {
  __cohabsPgPool?: Pool;
};

const SSL_MODES_REQUIRING_TLS = new Set(["require", "verify-ca", "verify-full"]);

function createPoolConfig(rawUrl: string): PoolConfig {
  const url = new URL(rawUrl);
  const sslMode = url.searchParams.get("sslmode")?.toLowerCase();
  const caCert = process.env.DATABASE_CA_CERT;
  const needsSsl =
    Boolean(caCert) ||
    (sslMode !== undefined && SSL_MODES_REQUIRING_TLS.has(sslMode)) ||
    process.env.DATABASE_SSL === "true";

  if (!needsSsl) {
    return {
      connectionString: rawUrl,
      ssl: false,
    };
  }

  // Strip sslmode so pg does not override our explicit ssl object.
  url.searchParams.delete("sslmode");

  return {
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

  if (process.env.NODE_ENV !== "production") {
    globalForDb.__cohabsPgPool = pool;
  }

  return pool;
}

export function getDb(): DatabaseInstance {
  return drizzle(getPool(), { schema });
}
