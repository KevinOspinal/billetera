import { today } from "./dates";
import { FOREIGN_KEY_VIOLATION, isDbError, query, transaction, type Queryable } from "./db";
import defaultCategories from "./default-categories.json";
import { isDebt, type AccountKind, type MovementKind } from "./domain";
import { formatMoney, type Currency } from "./money";

// Error con un mensaje pensado para mostrarse a la persona.
export class LedgerError extends Error {}
// No es un error: hay que preguntar antes de guardar.
export class OverdraftWarning extends Error {}

export type MovementInput = {
  kind: MovementKind;
  accountId: number;
  // Los montos viajan como texto ("1250.50") para que PostgreSQL los guarde exactos.
  amount: string;
  categoryId: number | null;
  toAccountId: number | null;
  toAmount: string | null;
  description: string;
  occurredOn: string;
};

type AccountRow = { id: number; currency: Currency; archived: boolean; rate: number | null };
type ExistingRow = { account_id: number; to_account_id: number | null; category_id: number | null; rate: string };

async function assetBalances(client: Queryable, userId: number) {
  const { rows } = await client.query<{ id: number; name: string; kind: AccountKind; currency: Currency; balance: number }>(
    `SELECT a.id, a.name, a.kind, a.currency, b.balance
       FROM accounts a JOIN account_balances b ON b.account_id = a.id
      WHERE a.user_id = $1`,
    [userId]
  );
  return new Map(rows.filter((row) => !isDebt(row.kind)).map((row) => [row.id, row]));
}

export async function saveMovement(userId: number, input: MovementInput, options: { id?: number; confirmed?: boolean } = {}) {
  if (input.occurredOn > today()) throw new LedgerError("La fecha no puede ser futura.");

  try {
    return await transaction(async (client) => {
      const before = await assetBalances(client, userId);

      let existing: ExistingRow | undefined;
      if (options.id) {
        const found = await client.query<ExistingRow>(
          "SELECT account_id, to_account_id, category_id, rate::text FROM transactions WHERE id = $1 AND user_id = $2 FOR UPDATE",
          [options.id, userId]
        );
        existing = found.rows[0];
        if (!existing) throw new LedgerError("Este movimiento ya no existe.");
      }

      const { rows: accounts } = await client.query<AccountRow>(
        `SELECT a.id, a.currency, a.archived_at IS NOT NULL AS archived,
                CASE WHEN a.currency = u.currency THEN 1 ELSE r.rate END AS rate
           FROM accounts a
           JOIN users u ON u.id = a.user_id
      LEFT JOIN exchange_rates r ON r.user_id = a.user_id AND r.currency = a.currency
          WHERE a.user_id = $1 AND a.id = ANY($2::int[])`,
        [userId, [input.accountId, input.toAccountId].filter((id) => id !== null)]
      );
      const usable = (id: number | null) => {
        const account = accounts.find((row) => row.id === id);
        const alreadyUsed = existing && (existing.account_id === id || existing.to_account_id === id);
        if (!account || (account.archived && !alreadyUsed)) throw new LedgerError("Elige una cuenta válida.");
        return account;
      };

      const account = usable(input.accountId);
      const isTransfer = input.kind === "transfer";
      let toAmount: string | null = null;

      if (isTransfer) {
        if (input.toAccountId === input.accountId) throw new LedgerError("Elige dos cuentas distintas.");
        const target = usable(input.toAccountId);
        toAmount = target.currency === account.currency ? input.amount : input.toAmount;
        if (!toAmount) throw new LedgerError(`Escribe cuánto llegó en ${target.currency}.`);
      } else if (input.categoryId !== existing?.category_id) {
        const { rowCount } = await client.query(
          "SELECT 1 FROM categories WHERE id = $1 AND user_id = $2 AND kind = $3 AND archived_at IS NULL",
          [input.categoryId, userId, input.kind]
        );
        if (!rowCount) throw new LedgerError("Elige una categoría.");
      }

      // Al editar se conserva la tasa original, salvo que cambie la cuenta.
      const rate = existing?.account_id === account.id ? existing.rate : account.rate;
      if (!rate) throw new LedgerError(`Falta la tasa de cambio de ${account.currency}. Agrégala en Cuentas.`);

      const values = [
        userId,
        input.kind,
        account.id,
        input.amount,
        rate,
        isTransfer ? null : input.categoryId,
        isTransfer ? input.toAccountId : null,
        toAmount,
        input.description,
        input.occurredOn,
      ];
      const saved = await client.query<{ id: number }>(
        options.id
          ? `UPDATE transactions
                SET kind = $2, account_id = $3, amount = $4, rate = $5, category_id = $6,
                    to_account_id = $7, to_amount = $8, description = $9, occurred_on = $10
              WHERE user_id = $1 AND id = $11 RETURNING id`
          : `INSERT INTO transactions
               (user_id, kind, account_id, amount, rate, category_id, to_account_id, to_amount, description, occurred_on)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
        options.id ? [...values, options.id] : values
      );

      if (!options.confirmed) {
        const after = await assetBalances(client, userId);
        for (const row of after.values()) {
          if (row.balance < 0 && row.balance < (before.get(row.id)?.balance ?? 0)) {
            throw new OverdraftWarning(`${row.name} quedaría en ${formatMoney(row.balance, row.currency)}.`);
          }
        }
      }
      return saved.rows[0]!.id;
    });
  } catch (error) {
    if (isDbError(error, FOREIGN_KEY_VIOLATION)) throw new LedgerError("La cuenta o la categoría no es válida.");
    throw error;
  }
}

export async function deleteMovement(userId: number, id: number) {
  await query("DELETE FROM transactions WHERE id = $1 AND user_id = $2", [id, userId]);
}

export type AccountInput = {
  name: string;
  kind: AccountKind;
  currency: Currency;
  // Lo que hay o lo que se debe, siempre en positivo.
  balance: string;
  // Solo hace falta cuando la moneda no es la principal.
  rate: string | null;
};

const signed = (kind: AccountKind, amount: string) => (isDebt(kind) ? `-${amount}` : amount);

export async function saveRate(client: Queryable, userId: number, currency: Currency, rate: string) {
  await client.query(
    `INSERT INTO exchange_rates (user_id, currency, rate) VALUES ($1, $2, $3)
     ON CONFLICT (user_id, currency) DO UPDATE SET rate = excluded.rate, updated_at = now()`,
    [userId, currency, rate]
  );
}

// Si nadie ocupa el lugar, la cuenta activa más antigua queda como principal.
async function ensurePrimary(client: Queryable, userId: number) {
  await client.query(
    `UPDATE accounts SET is_primary = true
      WHERE id = (SELECT id FROM accounts WHERE user_id = $1 AND archived_at IS NULL ORDER BY id LIMIT 1)
        AND NOT EXISTS (SELECT 1 FROM accounts WHERE user_id = $1 AND is_primary)`,
    [userId]
  );
}

export async function makePrimary(userId: number, id: number) {
  await transaction(async (client) => {
    await client.query("UPDATE accounts SET is_primary = false WHERE user_id = $1 AND is_primary", [userId]);
    await client.query("UPDATE accounts SET is_primary = true WHERE id = $1 AND user_id = $2 AND archived_at IS NULL", [id, userId]);
    await ensurePrimary(client, userId);
  });
}

export async function createAccount(userId: number, input: AccountInput) {
  return transaction(async (client) => {
    if (input.rate) await saveRate(client, userId, input.currency, input.rate);
    const { rows } = await client.query<{ ready: boolean }>(
      `SELECT u.currency = $2 OR EXISTS (SELECT 1 FROM exchange_rates r WHERE r.user_id = u.id AND r.currency = $2) AS ready
         FROM users u WHERE u.id = $1`,
      [userId, input.currency]
    );
    if (!rows[0]?.ready) throw new LedgerError(`Escribe cuánto vale hoy un ${input.currency}.`);
    const created = await client.query<{ id: number }>(
      "INSERT INTO accounts (user_id, name, kind, currency, opening_balance) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [userId, input.name, input.kind, input.currency, signed(input.kind, input.balance)]
    );
    await ensurePrimary(client, userId);
    return created.rows[0]!.id;
  });
}

// `realBalance` corrige el saldo sin inventar ingresos ni gastos: mueve el saldo inicial por la diferencia.
export async function updateAccount(userId: number, id: number, input: { name: string; realBalance: string | null }) {
  await transaction(async (client) => {
    const { rows } = await client.query<{ kind: AccountKind }>(
      "UPDATE accounts SET name = $3 WHERE id = $1 AND user_id = $2 RETURNING kind",
      [id, userId, input.name]
    );
    if (!rows[0]) throw new LedgerError("Esta cuenta ya no existe.");
    if (input.realBalance !== null) {
      await client.query(
        `UPDATE accounts a SET opening_balance = a.opening_balance + $3::numeric - b.balance
           FROM account_balances b WHERE b.account_id = a.id AND a.id = $1 AND a.user_id = $2`,
        [id, userId, signed(rows[0].kind, input.realBalance)]
      );
    }
  });
}

// Sin movimientos se borra; con movimientos se archiva para no perder el historial.
export async function removeAccount(userId: number, id: number) {
  await transaction(async (client) => {
    const { rowCount } = await client.query("SELECT 1 FROM transactions WHERE user_id = $2 AND $1 IN (account_id, to_account_id) LIMIT 1", [id, userId]);
    await client.query(
      rowCount
        ? "UPDATE accounts SET archived_at = now(), is_primary = false WHERE id = $1 AND user_id = $2"
        : "DELETE FROM accounts WHERE id = $1 AND user_id = $2",
      [id, userId]
    );
    await ensurePrimary(client, userId);
  });
}

export async function restoreAccount(userId: number, id: number) {
  await transaction(async (client) => {
    await client.query("UPDATE accounts SET archived_at = NULL WHERE id = $1 AND user_id = $2", [id, userId]);
    await ensurePrimary(client, userId);
  });
}

export type CategoryInput = { name: string; kind: "income" | "expense"; icon: string; tint: number };

export async function saveCategory(userId: number, input: CategoryInput, id?: number) {
  if (id) {
    await query("UPDATE categories SET name = $3, icon = $4, tint = $5 WHERE id = $1 AND user_id = $2", [id, userId, input.name, input.icon, input.tint]);
    return;
  }
  // Si existía archivada con el mismo nombre, vuelve con todo su historial.
  const revived = await query(
    `UPDATE categories SET archived_at = NULL, name = $2, icon = $4, tint = $5
      WHERE id = (SELECT id FROM categories
                   WHERE user_id = $1 AND kind = $3 AND lower(name) = lower($2) AND archived_at IS NOT NULL
                     AND NOT EXISTS (SELECT 1 FROM categories WHERE user_id = $1 AND kind = $3 AND lower(name) = lower($2) AND archived_at IS NULL)
                   ORDER BY archived_at DESC LIMIT 1)
  RETURNING id`,
    [userId, input.name, input.kind, input.icon, input.tint]
  );
  if (revived.length) return;
  await query("INSERT INTO categories (user_id, name, kind, icon, tint) VALUES ($1, $2, $3, $4, $5)", [
    userId,
    input.name,
    input.kind,
    input.icon,
    input.tint,
  ]);
}

export async function removeCategory(userId: number, id: number) {
  await transaction(async (client) => {
    await client.query("DELETE FROM budgets WHERE category_id = $1 AND user_id = $2", [id, userId]);
    const { rowCount } = await client.query("SELECT 1 FROM transactions WHERE category_id = $1 AND user_id = $2 LIMIT 1", [id, userId]);
    await client.query(
      rowCount
        ? "UPDATE categories SET archived_at = now() WHERE id = $1 AND user_id = $2"
        : "DELETE FROM categories WHERE id = $1 AND user_id = $2",
      [id, userId]
    );
  });
}

export async function saveBudget(userId: number, categoryId: number, amount: string) {
  try {
    await query(
      `INSERT INTO budgets (category_id, user_id, amount) VALUES ($1, $2, $3)
       ON CONFLICT (category_id) DO UPDATE SET amount = excluded.amount WHERE budgets.user_id = excluded.user_id`,
      [categoryId, userId, amount]
    );
  } catch (error) {
    if (isDbError(error, FOREIGN_KEY_VIOLATION)) throw new LedgerError("Elige una categoría de gasto.");
    throw error;
  }
}

export async function removeBudget(userId: number, categoryId: number) {
  await query("DELETE FROM budgets WHERE category_id = $1 AND user_id = $2", [categoryId, userId]);
}

export async function createUser(input: { name: string; email: string; passwordHash: string; currency: Currency }) {
  return transaction(async (client) => {
    const { rows } = await client.query<{ id: number }>(
      "INSERT INTO users (name, email, password_hash, currency) VALUES ($1, $2, $3, $4) RETURNING id",
      [input.name, input.email, input.passwordHash, input.currency]
    );
    const userId = rows[0]!.id;
    await client.query(
      `INSERT INTO categories (user_id, kind, name, icon, tint)
       SELECT $1, kind, name, icon, tint FROM jsonb_to_recordset($2::jsonb) AS c(kind text, name text, icon text, tint smallint)`,
      [userId, JSON.stringify(defaultCategories)]
    );
    return userId;
  });
}
