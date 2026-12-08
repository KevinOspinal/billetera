"use client";

import { ArrowLeftRight } from "lucide-react";
import { CategoryIcon } from "@/components/ui/category-icon";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/dates";
import type { Movement } from "@/lib/domain";
import { formatMoney } from "@/lib/money";
import { useComposer } from "./composer";

const KINDS = {
  income: { label: "Ingreso", sign: "+", badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300" },
  expense: { label: "Gasto", sign: "−", badge: "bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300" },
  transfer: { label: "Transferencia", sign: "", badge: "bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-300" },
};

function MovementIcon({ movement }: { movement: Movement }) {
  if (movement.kind !== "transfer") return <CategoryIcon icon={movement.categoryIcon!} tint={movement.categoryTint!} />;
  return (
    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-indigo-400 to-sky-400 text-white shadow-sm">
      <ArrowLeftRight className="size-5" />
    </span>
  );
}

const COLUMNS = "@4xl:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1fr)_7rem_8.5rem_6rem]";

// Cada fila abre el movimiento para editarlo. `compact` es la versión corta del dashboard.
export function MovementTable({ movements, today, compact = false }: { movements: Movement[]; today: string; compact?: boolean }) {
  const { openComposer } = useComposer();
  const wide = (className: string) => (compact ? "hidden" : className);

  return (
    <div className="@container">
      <div aria-hidden="true" className={cn("gap-4 border-b border-linea px-3 pb-3 text-sm font-medium text-suave", wide(cn("hidden @4xl:grid", COLUMNS)))}>
        <span>Concepto</span>
        <span>Cuenta</span>
        <span>Categoría</span>
        <span>Tipo</span>
        <span className="text-right">Monto</span>
        <span className="text-right">Fecha</span>
      </div>
      <ul className="divide-y divide-linea">
        {movements.map((movement) => {
          const { label, sign, badge } = KINDS[movement.kind];
          const account = movement.kind === "transfer" ? `${movement.accountName} → ${movement.toAccountName}` : movement.accountName;
          const date = formatShortDate(movement.occurredOn, today);
          return (
            <li key={movement.id} className="py-1">
              <button
                type="button"
                onClick={() => openComposer({ movement })}
                className={cn("flex w-full items-center gap-3 rounded-xl p-3 text-left text-sm transition duration-200 hover:bg-hundido active:scale-[.99]", !compact && cn("@4xl:grid @4xl:gap-4", COLUMNS))}
              >
                <span className="flex min-w-0 flex-1 items-center gap-3">
                  <MovementIcon movement={movement} />
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{movement.description || movement.categoryName || "Transferencia"}</span>
                    <span className={cn("block truncate text-suave", !compact && "@4xl:hidden")}>
                      {date} · {account}
                    </span>
                  </span>
                </span>
                <span className={wide("hidden truncate text-suave @4xl:block")}>{account}</span>
                <span className={wide("hidden truncate text-suave @4xl:block")}>{movement.categoryName ?? "—"}</span>
                <span className={cn("hidden @sm:block", !compact && "@4xl:block")}>
                  <span className={cn("inline-block rounded-full px-2.5 py-1 text-xs font-bold", badge)}>{label}</span>
                </span>
                <span className="text-right font-bold whitespace-nowrap tabular-nums">
                  {sign}
                  {formatMoney(movement.amount, movement.currency)}
                </span>
                <span className={wide("hidden text-right text-suave @4xl:block")}>{date}</span>
                <span className="sr-only">Editar</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
