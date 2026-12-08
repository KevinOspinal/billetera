import { ArrowDownRight, ArrowUpRight, ArrowLeftRight, ChartPie, ChartSpline, ChevronRight, Wallet, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { NewAccountForm } from "@/components/app/account-dialogs";
import { ComposeButton } from "@/components/app/composer";
import { ExpenseTabs } from "@/components/app/expense-tabs";
import { MovementTable } from "@/components/app/movement-table";
import { AreaChart } from "@/components/charts/area-chart";
import { budgetMessage, budgetState } from "@/components/charts/budget-meter";
import { Donut } from "@/components/charts/donut";
import { Card, Heading, IconBadge, buttonClass, expenseText, incomeText } from "@/components/ui/controls";
import { Rolling } from "@/components/ui/rolling";
import { Sunny } from "@/components/ui/sunny";
import { requireUser } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { formatMonth, formatShortDate, monthOf, today, weekStart } from "@/lib/dates";
import { formatMoney, type Currency } from "@/lib/money";
import { buildRunning, previousPeriod, sumDays } from "@/lib/periods";
import { getAccounts, getBudgets, getCategoryTotals, getDailyTotals, getMovements, summarize } from "@/lib/queries";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  const accounts = await getAccounts(user.id);
  if (!accounts.length) {
    return (
      <Card className="mx-auto w-full max-w-2xl">
        <Heading icon={Wallet} tone="from-emerald-500 to-teal-400" eyebrow="Primer paso">Crea tu primera cuenta</Heading>
        <p className="-mt-3 mb-6 text-sm text-suave">Puede ser tu banco, tu efectivo o una tarjeta. Después ya puedes registrar ingresos y gastos.</p>
        <NewAccountForm baseCurrency={user.currency} knownRates={[]} />
      </Card>
    );
  }

  const date = today();
  const month = { from: `${monthOf(date)}-01`, to: date };
  const before = previousPeriod(month);
  const week = { from: weekStart(date), to: date };
  const day = { from: date, to: date };
  const [days, previousDays, monthCategories, weekCategories, dayCategories, budgets, { movements }] = await Promise.all([
    getDailyTotals(user.id, month),
    getDailyTotals(user.id, before),
    getCategoryTotals(user.id, month),
    getCategoryTotals(user.id, week),
    getCategoryTotals(user.id, day),
    getBudgets(user.id, monthOf(date)),
    getMovements(user.id, {}, { size: 6 }),
  ]);

  const money = (value: number) => formatMoney(value, user.currency);
  const search = ({ from, to }: { from: string; to: string }) => `desde=${from}&hasta=${to}`;
  const { available, debt, netWorth } = summarize(accounts);
  const now = sumDays(days);
  const previous = sumDays(previousDays);
  const result = now.income - now.expense;
  const alerts = budgets.filter((budget) => budgetState(budget) !== "fine");
  const until = formatShortDate(before.to);

  return (
    <>
      <div className="cascada grid gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-[1.3fr_1fr_1fr]">
        <section className="brillo relative isolate grid content-between gap-5 overflow-hidden rounded-card p-5 shadow-xl shadow-blue-600/25 sm:p-6 md:col-span-2 xl:col-span-1">
          <span aria-hidden="true" className="absolute -top-20 -right-12 -z-10 size-56 rounded-full bg-white/10" />
          <span aria-hidden="true" className="absolute -right-20 -bottom-24 -z-10 size-56 rounded-full bg-cyan-300/25" />
          <div>
            <h2 className="font-bold">Saldo disponible</h2>
            <p className="text-4xl leading-tight font-black tabular-nums">
              <Rolling text={money(available)} />
            </p>
          </div>
          <p className="text-sm">{debt > 0 ? `Debes ${money(debt)}. Si pagas todo, te quedan ${money(netWorth)}.` : "No tienes deudas registradas."}</p>
        </section>
        <Summary title="Ingresos mensuales" icon={ArrowDownRight} tone="from-emerald-500 to-teal-400" paint="from-emerald-100 to-teal-50 dark:from-emerald-400/20 dark:to-teal-400/5" value={now.income} previous={previous.income} until={until} currency={user.currency} />
        <Summary title="Gastos mensuales" icon={ArrowUpRight} tone="from-rose-500 to-orange-400" paint="from-rose-100 to-orange-50 dark:from-rose-400/20 dark:to-orange-400/5" value={now.expense} previous={previous.expense} until={until} currency={user.currency} />
      </div>

      {alerts.length ? (
        <Link href="/budgets" className="flex items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-950 transition hover:-translate-y-0.5 hover:bg-amber-100 hover:shadow-md dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-100 dark:hover:bg-amber-400/15">
          <Sunny worried className="size-12" />
          <span className="flex-1">
            <strong className="font-extrabold">{alerts[0]!.name}:</strong> {budgetMessage(alerts[0]!, user.currency).toLowerCase()} este mes.
            {alerts.length > 1 ? ` Hay ${alerts.length - 1} más cerca del límite o por encima.` : ""}
          </span>
          <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      ) : null}

      <div className="cascada grid gap-4 sm:gap-6 xl:grid-cols-2">
        <Card>
          <Heading
            icon={ChartSpline}
            eyebrow={formatMonth(monthOf(date))}
            action={
              <dl className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {[
                  ["Ingresos", now.income, "text-indigo-700 dark:text-indigo-300"],
                  ["Gastos", now.expense, expenseText],
                  ["Resultado", result, result < 0 ? expenseText : incomeText],
                ].map(([label, value, className]) => (
                  <div key={label}>
                    <dt className="text-xs text-suave">{label}</dt>
                    <dd className={cn("font-extrabold tabular-nums", String(className))}>{money(Number(value))}</dd>
                  </div>
                ))}
              </dl>
            }
          >
            Ingresos vs. gastos
          </Heading>
          <AreaChart points={buildRunning(days, month)} currency={user.currency} label="Ingresos y gastos acumulados del mes" />
        </Card>
        <Card className="flex flex-col">
          <Heading icon={ChartPie} tone="from-pink-500 to-rose-400" eyebrow="Por categoría">Desglose de gastos</Heading>
          {monthCategories.length ? <Donut categories={monthCategories} currency={user.currency} search={search(month)} /> : <p className="text-sm text-suave">Cuando registres gastos este mes, aquí verás en qué se van.</p>}
        </Card>
        <Card>
          <ExpenseTabs
            currency={user.currency}
            tabs={[
              { label: "Este mes", empty: "No hay gastos este mes.", search: search(month), categories: monthCategories },
              { label: "Esta semana", empty: "No hay gastos esta semana.", search: search(week), categories: weekCategories },
              { label: "Hoy", empty: "No hay gastos hoy.", search: search(day), categories: dayCategories },
            ]}
          />
        </Card>
        <Card>
          <Heading
            icon={ArrowLeftRight}
            tone="from-sky-500 to-cyan-400"
            action={
              movements.length ? (
                <Link href="/transactions" className={buttonClass({ size: "sm", variant: "ghost" })}>
                  Ver todas
                </Link>
              ) : null
            }
          >
            Transacciones recientes
          </Heading>
          {movements.length ? (
            <div className="-mx-3 -mb-3">
              <MovementTable movements={movements} today={date} compact />
            </div>
          ) : (
            <div className="grid justify-items-start gap-4">
              <p className="text-sm text-suave">Tu cuenta está lista. Registra un ingreso o un gasto para empezar.</p>
              <ComposeButton className={buttonClass()}>Registrar movimiento</ComposeButton>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

type SummaryProps = { title: string; icon: LucideIcon; tone: string; paint: string; value: number; previous: number; until: string; currency: Currency };

function Summary({ title, icon, tone, paint, value, previous, until, currency }: SummaryProps) {
  return (
    <section className={cn("grid content-between gap-5 rounded-card bg-papel bg-linear-to-br p-5 shadow-lg shadow-indigo-900/5 transition duration-300 hover:-translate-y-1 sm:p-6", paint)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-bold">{title}</h2>
          <p className="text-2xl leading-tight font-black tabular-nums sm:text-3xl">
            <Rolling text={formatMoney(value, currency)} />
          </p>
        </div>
        <IconBadge icon={icon} tone={tone} className="size-12 rounded-2xl" />
      </div>
      <p className="text-sm">{previous ? `Al ${until} llevabas ${formatMoney(previous, currency)}` : "Sin datos del mes anterior"}</p>
    </section>
  );
}
