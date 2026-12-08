import { isDate, monthOf } from "./dates";
import type { MovementKind } from "./domain";
import type { Period } from "./periods";

export type Search = Record<string, string | string[] | undefined>;

const MAX_ID = 2147483647;
const text = (value: Search[string]) => (typeof value === "string" ? value : "");

export const toId = (value: Search[string]) => {
  const id = Number(text(value));
  return Number.isInteger(id) && id > 0 && id <= MAX_ID ? id : undefined;
};

// Lee los filtros de la dirección y descarta lo que no sea válido.
export function readFilters(params: Search, today: string) {
  const [first, second] = [params.desde, params.hasta].map((value) => (isDate(value) ? (value > today ? today : value) : undefined));
  const reversed = first && second && first > second;
  return {
    from: reversed ? second : first,
    to: reversed ? first : second,
    accountId: toId(params.cuenta),
    categoryId: toId(params.categoria),
    kind: (["income", "expense", "transfer"] as MovementKind[]).find((kind) => kind === params.tipo),
    search: text(params.buscar).trim().slice(0, 60),
  };
}

// Los reportes siempre tienen un periodo: el mes actual si no se elige otro.
export function readPeriod({ from, to }: Partial<Period>, today: string): Period {
  return { from: from ?? `${monthOf(to ?? today)}-01`, to: to ?? today };
}
