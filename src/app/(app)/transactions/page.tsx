import type { Metadata } from "next";
import Link from "next/link";
import { ComposeButton } from "@/components/app/composer";
import { FilterBar } from "@/components/app/filter-bar";
import { MovementTable } from "@/components/app/movement-table";
import { Card, buttonClass } from "@/components/ui/controls";
import { Sunny } from "@/components/ui/sunny";
import { requireUser } from "@/lib/auth";
import { today } from "@/lib/dates";
import { readFilters, toId, type Search } from "@/lib/filters";
import { formatMoney } from "@/lib/money";
import { presets } from "@/lib/periods";
import { getAccounts, getCategories, getMovements } from "@/lib/queries";

export const metadata: Metadata = { title: "Transacciones" };

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireUser();
  const params = await searchParams;
  const date = today();
  const filters = readFilters(params, date);
  const [accounts, archived, categories, { movements, page, pages, count, income, expense }] = await Promise.all([
    getAccounts(user.id),
    getAccounts(user.id, { archived: true }),
    getCategories(user.id),
    getMovements(user.id, filters, { size: 25, page: toId(params.pagina) }),
  ]);

  const values = {
    buscar: filters.search,
    tipo: filters.kind ?? "",
    categoria: String(filters.categoryId ?? ""),
    cuenta: String(filters.accountId ?? ""),
    desde: filters.from ?? "",
    hasta: filters.to ?? "",
  };
  const filtered = Object.values(values).some(Boolean);
  const pageHref = (next: number) => `/transactions?${new URLSearchParams(Object.entries({ ...values, pagina: String(next) }).filter(([, value]) => value))}`;

  return (
    <>
      <FilterBar values={values} presets={presets(date).slice(0, 3)} today={date} accounts={[...accounts, ...archived]} categories={categories} />
      <Card>
        {count ? (
          <>
            <p className="mb-5 flex flex-wrap gap-x-5 gap-y-1 px-3 text-sm text-suave">
              <span>{count === 1 ? "1 movimiento" : `${count} movimientos`}</span>
              <span>
                Ingresos <strong className="font-semibold text-texto tabular-nums">{formatMoney(income, user.currency)}</strong>
              </span>
              <span>
                Gastos <strong className="font-semibold text-texto tabular-nums">{formatMoney(expense, user.currency)}</strong>
              </span>
            </p>
            <MovementTable movements={movements} today={date} />
          </>
        ) : (
          <div className="grid justify-items-center gap-4 py-10 text-center">
            <Sunny className="size-24" />
            <p>{filtered ? "No se encontraron transacciones con estos filtros." : "Aún no has registrado movimientos."}</p>
            {filtered ? (
              <Link href="/transactions" className={buttonClass({ variant: "ghost" })}>
                Quitar filtros
              </Link>
            ) : (
              <ComposeButton className={buttonClass()}>Registrar el primero</ComposeButton>
            )}
          </div>
        )}
        {pages > 1 ? (
          <nav aria-label="Páginas" className="mt-4 flex items-center justify-between gap-3 border-t border-linea pt-5 text-sm">
            {page > 1 ? (
              <Link href={pageHref(page - 1)} className={buttonClass({ variant: "ghost" })}>
                Anterior
              </Link>
            ) : (
              <span />
            )}
            <span className="text-suave">
              Página {page} de {pages}
            </span>
            {page < pages ? (
              <Link href={pageHref(page + 1)} className={buttonClass({ variant: "ghost" })}>
                Siguiente
              </Link>
            ) : (
              <span />
            )}
          </nav>
        ) : null}
      </Card>
    </>
  );
}
