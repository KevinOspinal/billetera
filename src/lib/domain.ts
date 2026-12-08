import type { Currency } from "./money";

export const ACCOUNT_KINDS = ["bank", "savings", "cash", "credit", "loan"] as const;
export type AccountKind = (typeof ACCOUNT_KINDS)[number];

export const ACCOUNT_KIND_NAMES: Record<AccountKind, string> = {
  bank: "Cuenta bancaria",
  savings: "Cuenta de ahorros",
  cash: "Efectivo",
  credit: "Tarjeta de crédito",
  loan: "Préstamo",
};

export const isDebt = (kind: AccountKind) => kind === "credit" || kind === "loan";

export type MovementKind = "income" | "expense" | "transfer";

export type Account = {
  id: number;
  name: string;
  kind: AccountKind;
  currency: Currency;
  isPrimary: boolean;
  balance: number;
  baseBalance: number;
  hasMovements: boolean;
};

export type Category = {
  id: number;
  name: string;
  kind: "income" | "expense";
  icon: string;
  tint: number;
  uses: number;
};

export type Movement = {
  id: number;
  kind: MovementKind;
  amount: number;
  currency: Currency;
  accountId: number;
  accountName: string;
  categoryId: number | null;
  categoryName: string | null;
  categoryIcon: string | null;
  categoryTint: number | null;
  toAccountId: number | null;
  toAccountName: string | null;
  toCurrency: Currency | null;
  toAmount: number | null;
  description: string;
  occurredOn: string;
};

export type ActionResult = { ok: true; redirectTo?: string } | { ok: false; error?: string; warning?: string };
