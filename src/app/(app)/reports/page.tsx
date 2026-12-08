import { CalendarRange, ChartPie, ChartSpline, Scale } from "lucide-react";
import type { Metadata } from "next";
import { FilterBar } from "@/components/app/filter-bar";
import { SECTIONS } from "@/components/app/sections";
import { AreaChart } from "@/components/charts/area-chart";
import { CategoryBars } from "@/components/charts/category-bars";
import { Card, Figure, Heading, expenseText, incomeText, soft } from "@/components/ui/controls";
import { requireUser } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { daysBetween, formatShortDate, today } from "@/lib/dates";
import { readFilters, readPeriod, type Search } from "@/lib/filters";
import { formatMoney } from "@/lib/money";
import { buildSeries, presets, previousPeriod, sumDays, type Period } from "@/lib/periods";
import { getAccounts, getCategories, getCategoryTotals, getDailyTotals } from "@/lib/queries";

export const metadata: Metadata = { title: "Reportes" };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireUser();
  const date = today();
  const { from, to, accountId, categoryId } = readFilters(await searchParams, date);
  const period = readPeriod({ from, to }, date);
  const before = previousPeriod(period);
  const scope = { accountId, categoryId };
  const [accounts, archived, categories, days, previousDays, totals] = await Promise.all([
    getAccounts(user.id),
    getAccounts(user.id, { archived: true }),
    getCategories(user.id),
    getDailyTotals(user.id, { ...period, ...scope }),
    getDailyTotals(user.id, { ...before, ...scope }),
    getCategoryTotals(user.id, { ...period, ...scope }),
  ]);

  const money = (value: number) => formatMoney(value, user.currency);
  const range = ({ from: start, to: end }: Period) => `${formatShortDate(start, date)} al ${formatShortDate(end, date)}`;
  const now = sumDays(days);
  const previous = sumDays(previousDays);
  const saved = now.income - now.expense;
  const coverage = now.expense ? Math.round((now.income / now.expense) * 100) : null;
  const highest = days.reduce((max, day) => (day.expense > max.expense ? day : max), { date: "", income: 0, expense: 0 });
  const values = { categoria: String(categoryId ?? ""), cuenta: String(accountId ?? ""), desde: period.from, hasta: period.to };
  const search = new URLSearchParams({ desde: period.from, hasta: period.to, ...(accountId ? { cuenta: values.cuenta } : {}) }).toString();
  const rows = [
    { label: "Ingresos", current: now.income, previous: previous.income, goodUp: true },
    { label: "Gastos", current: now.expense, previous: previous.expense, goodUp: false },
    { label: "Ahorro", current: saved, previous: previous.income - previous.expense, goodUp: true },
  ];

  return (
    <>
      <FilterBar values={values} presets={presets(date)} today={date} accounts={[...accounts, ...archived]} categories={categories} />

      <Card>
        <Heading icon={CalendarRange} tone={SECTIONS.reports.tone} eyebrow="Panel de análisis">Del {range(period)}</Heading>
        <dl className="grid gap-3 @lg:grid-cols-2 @lg:gap-4 @4xl:grid-cols-4">
          <Figure label="Ingresos" tone={soft.sky} value={money(now.income)} />
          <Figure label="Gastos" tone={soft.rose} value={money(now.expense)} />
          <Figure label="Ahorro neto" tone={saved < 0 ? soft.rose : soft.green} value={money(saved)} className={saved < 0 ? expenseText : incomeText} />
          <Figure
            label="Cobertura"
            tone={soft.violet}
            value={coverage === null ? "Sin gastos" : `${coverage}%`}
            note={coverage === null ? undefined : coverage >= 100 ? "Tus ingresos cubren los gastos" : "Tus ingresos no alcanzan a cubrir los gastos"}
          />
        </dl>
      </Card>

      <div className="grid items-start gap-4 sm:gap-6 xl:grid-cols-[1.35fr_1fr]">
        <Card>
          <Heading icon={ChartSpline} eyebrow="Análisis temporal">Ingresos vs. gastos</Heading>
          <AreaChart points={buildSeries(days, period)} currency={user.currency} label="Ingresos y gastos del periodo" />
          <dl className="mt-5 grid gap-3 @md:grid-cols-2 @md:gap-4">
            <Figure label="Gasto diario promedio" tone={soft.amber} value={money(Math.round(now.expense / (daysBetween(period.from, period.to) + 1)))} />
            <Figure label="Día de mayor gasto" tone={soft.rose} value={money(highest.expense)} note={highest.date ? formatShortDate(highest.date, date) : undefined} />
          </dl>
        </Card>
        <Card>
          <Heading icon={ChartPie} tone="from-pink-500 to-rose-400" eyebrow="Distribución">Gastos por categoría</Heading>
          {totals.length ? <CategoryBars categories={totals} currency={user.currency} search={search} /> : <p className="text-sm text-suave">No hay gastos en este periodo.</p>}
        </Card>
      </div>

      <Card>
        <Heading icon={Scale} tone="from-amber-400 to-orange-400" eyebrow={`Comparado con el periodo del ${range(before)}`}>Variación</Heading>
        <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          <table className="w-full text-sm whitespace-nowrap">
            <thead>
              <tr className="border-b border-linea text-right text-suave *:pb-3 *:pl-5 *:font-medium first:*:pl-0">
                <th className="text-left">Métrica</th>
                <th>Actual</th>
                <th>Anterior</th>
                <th>Variación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linea tabular-nums">
              {rows.map(({ label, current, previous: old, goodUp }) => {
                const difference = current - old;
                return (
                  <tr key={label} className="text-right *:py-3.5 *:pl-5">
                    <th scope="row" className="pl-0! text-left font-semibold">
                      {label}
                    </th>
                    <td>{money(current)}</td>
                    <td className="text-suave">{money(old)}</td>
                    <td className={cn("font-semibold", difference !== 0 && (difference > 0 === goodUp ? incomeText : expenseText))}>
                      {difference ? `${difference > 0 ? "+" : "−"}${money(Math.abs(difference))}` : "Igual"}
                      {difference && old > 0 ? ` (${Math.abs(Math.round((difference / old) * 100))}%)` : ""}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
