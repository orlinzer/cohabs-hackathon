import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

const SSL_MODES_REQUIRING_TLS = new Set(["require", "verify-ca", "verify-full"]);

function createPoolConfig(rawUrl) {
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

  url.searchParams.delete("sslmode");

  return {
    connectionString: url.toString(),
    ssl: caCert
      ? { rejectUnauthorized: true, ca: caCert }
      : { rejectUnauthorized: false },
  };
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }

  const pool = new Pool(createPoolConfig(databaseUrl));

  try {
    const db = drizzle(pool);
    await migrate(db, {
      migrationsFolder: "./drizzle",
      migrationsSchema: "public",
    });
    console.log("Database migrations applied successfully.");
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Database migration failed:", error);
  process.exit(1);
});
