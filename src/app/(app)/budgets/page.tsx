import { PiggyBank } from "lucide-react";
import type { Metadata } from "next";
import { BudgetTile, NewBudgetButton } from "@/components/app/budget-dialog";
import { SECTIONS } from "@/components/app/sections";
import { Meter } from "@/components/charts/budget-meter";
import { Card, Figure, Heading, expenseText, incomeText, soft } from "@/components/ui/controls";
import { requireUser } from "@/lib/auth";
import { daysBetween, formatMonth, monthEnd, monthOf, shiftMonth, today } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { getBudgets, getCategories, getCategoryTotals } from "@/lib/queries";

export const metadata: Metadata = { title: "Presupuestos" };

export default async function BudgetsPage() {
  const user = await requireUser();
  const date = today();
  const month = monthOf(date);
  const lastMonth = shiftMonth(month, -1);
  const [budgets, categories, lastTotals] = await Promise.all([
    getBudgets(user.id, month),
    getCategories(user.id),
    getCategoryTotals(user.id, { from: `${lastMonth}-01`, to: monthEnd(lastMonth) }),
  ]);

  const taken = new Set(budgets.map((budget) => budget.categoryId));
  const options = categories
    .filter((category) => category.kind === "expense" && !taken.has(category.id))
    .map(({ id, name }) => ({ id, name, lastMonth: lastTotals.find((total) => total.id === id)?.total ?? 0 }));
  const limit = budgets.reduce((sum, budget) => sum + budget.limit, 0);
  const spent = budgets.reduce((sum, budget) => sum + budget.spent, 0);
  const daysLeft = daysBetween(date, monthEnd(month)) + 1;

  return (
    <>
      <Card>
        <Heading icon={PiggyBank} tone={SECTIONS.budgets.tone} eyebrow="Planeación mensual" action={<NewBudgetButton options={options} currency={user.currency} />}>
          {formatMonth(month)}
        </Heading>
        {budgets.length ? (
          <div className="grid gap-5">
            <dl className="grid gap-3 @2xl:grid-cols-3 @2xl:gap-4">
              <Figure label="Límite total" tone={soft.sky} value={formatMoney(limit, user.currency)} />
              <Figure label="Gastado" tone={soft.rose} value={formatMoney(spent, user.currency)} className={expenseText} />
              <Figure tone={spent > limit ? soft.rose : soft.green} label={spent > limit ? "Te pasaste por" : "Disponible"} value={formatMoney(Math.abs(limit - spent), user.currency)} className={spent > limit ? expenseText : incomeText} />
            </dl>
            <div className="grid gap-2">
              <Meter label="Todos los presupuestos" limit={limit} spent={spent} />
              <p className="flex justify-between text-sm text-suave">
                <span>{Math.round((spent / limit) * 100)}% utilizado</span>
                <span>{daysLeft === 1 ? "Último día del mes" : `Quedan ${daysLeft} días`}</span>
              </p>
            </div>
          </div>
        ) : (
          <p className="text-suave">Ponle un límite mensual a las categorías en las que más gastas. Verás un aviso al llegar al 80%.</p>
        )}
      </Card>
      <div className="cascada grid gap-4 sm:gap-6 md:grid-cols-2 2xl:grid-cols-3">
        {budgets.map((budget) => (
          <BudgetTile key={budget.categoryId} budget={budget} currency={user.currency} />
        ))}
      </div>
    </>
  );
}
