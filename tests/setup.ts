import pg from "pg";
import { migrate } from "../scripts/migrate.mjs";

// Crea desde cero la base de pruebas. El nombre debe terminar en _test para no borrar otra por error.
export default async function setup() {
  const url = new URL(process.env.TEST_DATABASE_URL ?? "postgresql://lumina:lumina@localhost:5441/lumina_test");
  const name = url.pathname.slice(1);
  if (!/^[a-z_]+_test$/.test(name)) throw new Error("La base de datos de pruebas debe terminar en _test.");

  const admin = new URL(url);
  admin.pathname = "/postgres";
  const client = new pg.Client({ connectionString: admin.href });
  await client.connect();
  await client.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await client.query(`CREATE DATABASE ${name}`);
  await client.end();
  await migrate(url.href);
}
