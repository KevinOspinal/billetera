import pg from "pg";

// Las fechas se manejan como texto "AAAA-MM-DD" para que ninguna zona horaria las corra un día.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);
// Los montos tienen como máximo 14 enteros y 2 decimales: caben sin error en un número.
pg.types.setTypeParser(pg.types.builtins.NUMERIC, (value) => Number(value));

const globalForPool = globalThis as unknown as { luminaPool?: pg.Pool };

function getPool() {
  globalForPool.luminaPool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL });
  return globalForPool.luminaPool;
}

export type Queryable = Pick<pg.PoolClient, "query">;

export async function query<Row extends pg.QueryResultRow>(text: string, values: unknown[] = []): Promise<Row[]> {
  const result = await getPool().query<Row>(text, values);
  return result.rows;
}

// Ejecuta todo dentro de una transacción SQL. Si `work` falla, no se guarda nada.
export async function transaction<T>(work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export function isDbError(error: unknown, code: string) {
  return error instanceof Error && "code" in error && error.code === code;
}

export const UNIQUE_VIOLATION = "23505";
export const FOREIGN_KEY_VIOLATION = "23503";

export async function closePool() {
  await globalForPool.luminaPool?.end();
  globalForPool.luminaPool = undefined;
}
