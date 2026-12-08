import { CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";
import { CategoryIcon } from "@/components/ui/category-icon";
import { expenseText, incomeText } from "@/components/ui/controls";
import { cn } from "@/lib/cn";
import { formatMoney, type Currency } from "@/lib/money";
import type { Budget } from "@/lib/queries";

export function budgetState({ limit, spent }: Pick<Budget, "limit" | "spent">) {
  if (spent > limit) return "over";
  return spent >= limit * 0.8 ? "near" : "fine";
}

export function budgetMessage({ limit, spent }: Pick<Budget, "limit" | "spent">, currency: Currency) {
  const left = limit - spent;
  if (left < 0) return `Te pasaste por ${formatMoney(-left, currency)}`;
  return left ? `Te quedan ${formatMoney(left, currency)}` : "Llegaste justo al límite";
}

const STATES = {
  fine: { icon: CircleCheck, bar: "from-sky-400 to-emerald-400", text: incomeText },
  near: { icon: TriangleAlert, bar: "from-amber-300 to-orange-400", text: "text-amber-800 dark:text-amber-300" },
  over: { icon: CircleAlert, bar: "from-rose-400 to-rose-600", text: expenseText },
};

export function Meter({ label, limit, spent }: { label: string; limit: number; spent: number }) {
  const percent = limit ? Math.round((spent / limit) * 100) : 0;
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(percent, 100)} aria-valuetext={`${percent}% utilizado`} className="h-3 overflow-hidden rounded-full bg-linea">
      <div className={cn("h-full animate-crecer rounded-full bg-linear-to-r", STATES[budgetState({ limit, spent })].bar)} style={{ width: `${Math.min(percent, 100)}%` }} />
    </div>
  );
}

export function BudgetMeter({ budget, currency }: { budget: Budget; currency: Currency }) {
  const { icon: Icon, text } = STATES[budgetState(budget)];
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3">
        <CategoryIcon {...budget} />
        <h2 className="min-w-0 flex-1 truncate font-extrabold">{budget.name}</h2>
        <p className="text-sm text-suave tabular-nums">{Math.round((budget.spent / budget.limit) * 100)}% utilizado</p>
      </div>
      <p className="text-xl font-extrabold tabular-nums">
        {formatMoney(budget.spent, currency)} <span className="text-base font-normal text-suave">/ {formatMoney(budget.limit, currency)}</span>
      </p>
      <Meter label={`Presupuesto de ${budget.name}`} {...budget} />
      <p className={cn("flex items-center gap-2 text-sm font-bold", text)}>
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        {budgetMessage(budget, currency)}
      </p>
    </div>
  );
}
