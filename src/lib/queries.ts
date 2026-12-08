import { monthEnd } from "./dates";
import { query } from "./db";
import { isDebt, type Account, type Category, type Movement, type MovementKind } from "./domain";
import type { Currency } from "./money";

// Monto de un movimiento en la moneda principal.
const BASE = "round(t.amount * t.rate, 2)";

export function getAccounts(userId: number, { archived = false } = {}) {
  return query<Account>(
    `SELECT a.id, a.name, a.kind, a.currency, a.is_primary AS "isPrimary", b.balance,
            round(b.balance * CASE WHEN a.currency = u.currency THEN 1 ELSE COALESCE(r.rate, 0) END, 2) AS "baseBalance",
            uses.total > 0 AS "hasMovements"
       FROM accounts a
       JOIN users u ON u.id = a.user_id
       JOIN account_balances b ON b.account_id = a.id
  LEFT JOIN exchange_rates r ON r.user_id = a.user_id AND r.currency = a.currency
 CROSS JOIN LATERAL (SELECT count(*) AS total FROM transactions t WHERE t.user_id = a.user_id AND a.id IN (t.account_id, t.to_account_id)) uses
      WHERE a.user_id = $1 AND (a.archived_at IS NOT NULL) = $2
      ORDER BY a.is_primary DESC, uses.total DESC, a.id`,
    [userId, archived]
  );
}

export function getRates(userId: number) {
  return query<{ currency: Currency; rate: number }>("SELECT currency, rate FROM exchange_rates WHERE user_id = $1 ORDER BY currency", [userId]);
}

export function getCategories(userId: number) {
  return query<Category>(
    `SELECT c.id, c.name, c.kind, c.icon, c.tint, count(t.id)::int AS uses
       FROM categories c LEFT JOIN transactions t ON t.category_id = c.id
      WHERE c.user_id = $1 AND c.archived_at IS NULL
      GROUP BY c.id ORDER BY uses DESC, c.id`,
    [userId]
  );
}

export function summarize(accounts: Account[]) {
  let available = 0;
  let debt = 0;
  for (const account of accounts) {
    if (isDebt(account.kind)) debt -= account.baseBalance;
    else available += account.baseBalance;
  }
  return { available, debt, netWorth: available - debt };
}

export type PeriodFilters = { from?: string; to?: string; accountId?: number; categoryId?: number };
export type MovementFilters = PeriodFilters & { kind?: MovementKind; search?: string };

function buildWhere(userId: number, filters: MovementFilters) {
  const values: unknown[] = [userId];
  const where = ["t.user_id = $1"];
  const add = (build: (placeholder: string) => string, value: unknown) => {
    if (value === undefined || value === "") return;
    values.push(value);
    where.push(build(`$${values.length}`));
  };
  add((p) => `t.occurred_on >= ${p}`, filters.from);
  add((p) => `t.occurred_on <= ${p}`, filters.to);
  add((p) => `t.kind = ${p}`, filters.kind);
  add((p) => `${p}::int IN (t.account_id, t.to_account_id)`, filters.accountId);
  add((p) => `t.category_id = ${p}`, filters.categoryId);
  add((p) => `(t.description ILIKE ${p} OR c.name ILIKE ${p} OR a.name ILIKE ${p})`, filters.search && `%${filters.search.replace(/[\\%_]/g, "\\$&")}%`);
  return { where: where.join(" AND "), values };
}

const MOVEMENTS = `transactions t
       JOIN accounts a ON a.id = t.account_id
  LEFT JOIN accounts d ON d.id = t.to_account_id
  LEFT JOIN categories c ON c.id = t.category_id`;

export async function getMovements(userId: number, filters: MovementFilters, { size, page = 1 }: { size: number; page?: number }) {
  const { where, values } = buildWhere(userId, filters);
  const [totals] = await query<{ count: number; income: number; expense: number }>(
    `SELECT count(*)::int AS count,
            COALESCE(SUM(${BASE}) FILTER (WHERE t.kind = 'income'), 0) AS income,
            COALESCE(SUM(${BASE}) FILTER (WHERE t.kind = 'expense'), 0) AS expense
       FROM ${MOVEMENTS} WHERE ${where}`,
    values
  );
  const pages = Math.max(Math.ceil(totals!.count / size), 1);
  const current = Math.min(page, pages);
  const movements = await query<Movement>(
    `SELECT t.id, t.kind, t.amount, a.currency,
            t.account_id AS "accountId", a.name AS "accountName",
            t.category_id AS "categoryId", c.name AS "categoryName", c.icon AS "categoryIcon", c.tint AS "categoryTint",
            t.to_account_id AS "toAccountId", d.name AS "toAccountName", d.currency AS "toCurrency", t.to_amount AS "toAmount",
            t.description, t.occurred_on AS "occurredOn"
       FROM ${MOVEMENTS} WHERE ${where}
      ORDER BY t.occurred_on DESC, t.id DESC
      LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    [...values, size, (current - 1) * size]
  );
  return { movements, page: current, pages, ...totals! };
}

export type DayTotals = { date: string; income: number; expense: number };

// Solo los días con ingresos o gastos, en orden. Las transferencias no cuentan.
export function getDailyTotals(userId: number, filters: PeriodFilters) {
  const { where, values } = buildWhere(userId, filters);
  return query<DayTotals>(
    `SELECT t.occurred_on AS date,
            COALESCE(SUM(${BASE}) FILTER (WHERE t.kind = 'income'), 0) AS income,
            COALESCE(SUM(${BASE}) FILTER (WHERE t.kind = 'expense'), 0) AS expense
       FROM transactions t WHERE ${where} AND t.kind <> 'transfer'
      GROUP BY 1 ORDER BY 1`,
    values
  );
}

export type CategoryTotal = { id: number; name: string; icon: string; tint: number; total: number };

export function getCategoryTotals(userId: number, filters: PeriodFilters) {
  const { where, values } = buildWhere(userId, filters);
  return query<CategoryTotal>(
    `SELECT c.id, c.name, c.icon, c.tint, SUM(${BASE}) AS total
       FROM transactions t JOIN categories c ON c.id = t.category_id
      WHERE ${where} AND t.kind = 'expense'
      GROUP BY c.id ORDER BY total DESC, c.name`,
    values
  );
}

export type Budget = { categoryId: number; name: string; icon: string; tint: number; limit: number; spent: number };

export function getBudgets(userId: number, month: string) {
  return query<Budget>(
    `SELECT b.category_id AS "categoryId", c.name, c.icon, c.tint, b.amount AS "limit", COALESCE(SUM(${BASE}), 0) AS spent
       FROM budgets b
       JOIN categories c ON c.id = b.category_id
  LEFT JOIN transactions t ON t.category_id = b.category_id AND t.occurred_on BETWEEN $2 AND $3
      WHERE b.user_id = $1
      GROUP BY b.category_id, c.id
      ORDER BY COALESCE(SUM(${BASE}), 0) / b.amount DESC, c.name`,
    [userId, `${month}-01`, monthEnd(month)]
  );
}
