import { readdir, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import pg from "pg";

const FOLDER = new URL("../db/migrations/", import.meta.url);

export async function migrate(connectionString) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    // Evita que dos despliegues migren a la vez.
    await client.query("SELECT pg_advisory_lock(727001)");
    await client.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
    const { rows } = await client.query("SELECT name FROM schema_migrations");
    const applied = new Set(rows.map((row) => row.name));
    const pending = (await readdir(FOLDER)).filter((name) => name.endsWith(".sql") && !applied.has(name)).sort();

    for (const name of pending) {
      const sql = await readFile(new URL(name, FOLDER), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [name]);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
    return pending;
  } finally {
    await client.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL. Copia .env.example como .env.local.");
  const done = await migrate(process.env.DATABASE_URL);
  console.log(done.length ? `Migraciones aplicadas: ${done.join(", ")}` : "La base de datos ya está al día.");
}
