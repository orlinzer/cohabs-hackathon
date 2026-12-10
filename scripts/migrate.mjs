import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";

const SSL_MODES_REQUIRING_TLS = new Set(["require", "verify-ca", "verify-full"]);
const MIGRATION_LOCK_ID = 74839201;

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

async function applyMigrations(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS "__drizzle_migrations" (
      id SERIAL PRIMARY KEY,
      hash text NOT NULL,
      created_at bigint
    );
  `);

  const appliedResult = await client.query(
    'SELECT hash FROM "__drizzle_migrations";',
  );
  const appliedHashes = new Set(appliedResult.rows.map((row) => row.hash));

  const migrationsDir = path.resolve("drizzle");
  const journalRaw = await readFile(
    path.join(migrationsDir, "meta", "_journal.json"),
    "utf8",
  );
  const journal = JSON.parse(journalRaw);

  for (const entry of journal.entries) {
    const sqlPath = path.join(migrationsDir, `${entry.tag}.sql`);
    const sqlContent = await readFile(sqlPath, "utf8");
    const hash = createHash("sha256").update(sqlContent).digest("hex");

    if (appliedHashes.has(hash)) {
      continue;
    }

    const statements = sqlContent
      .split("--> statement-breakpoint")
      .map((statement) => statement.trim())
      .filter(Boolean);

    await client.query("BEGIN");
    try {
      for (const statement of statements) {
        await client.query(statement);
      }
      await client.query(
        'INSERT INTO "__drizzle_migrations" (hash, created_at) VALUES ($1, $2);',
        [hash, entry.when],
      );
      await client.query("COMMIT");
      console.log(`Applied migration: ${entry.tag}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }

  const pool = new Pool(createPoolConfig(databaseUrl));
  const client = await pool.connect();

  try {
    await client.query("SELECT pg_advisory_lock($1);", [MIGRATION_LOCK_ID]);
    try {
      await applyMigrations(client);
      console.log("Database migrations applied successfully.");
    } finally {
      await client.query("SELECT pg_advisory_unlock($1);", [MIGRATION_LOCK_ID]);
    }
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Database migration failed:", error);
  process.exit(1);
});
