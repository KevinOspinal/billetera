import { daysBetween, formatMonth, formatShortDate, monthEnd, monthOf, shiftDay, shiftMonth } from "./dates";
import type { DayTotals } from "./queries";

// Los periodos incluyen los dos extremos.
export type Period = { from: string; to: string };
export type Point = { label: string; title: string; income: number; expense: number };

export function presets(today: string) {
  const month = monthOf(today);
  return [
    { label: "Mes actual", from: `${month}-01`, to: today },
    { label: "Mes anterior", from: `${shiftMonth(month, -1)}-01`, to: monthEnd(shiftMonth(month, -1)) },
    { label: "Últimos 30 días", from: shiftDay(today, -29), to: today },
    { label: "Último trimestre", from: `${shiftMonth(month, -2)}-01`, to: today },
    { label: "Últimos 6 meses", from: `${shiftMonth(month, -5)}-01`, to: today },
  ];
}

// Un mes a medias se compara con el mismo tramo del mes anterior. Un rango libre, con los días justo antes.
export function previousPeriod({ from, to }: Period): Period {
  if (!from.endsWith("-01")) {
    const length = daysBetween(from, to) + 1;
    return { from: shiftDay(from, -length), to: shiftDay(to, -length) };
  }
  let months = 1;
  while (shiftMonth(monthOf(from), months) <= monthOf(to)) months += 1;
  const lastMonth = shiftMonth(monthOf(to), -months);
  const end = monthEnd(lastMonth);
  const sameDay = `${lastMonth}-${to.slice(8)}`;
  return { from: `${shiftMonth(monthOf(from), -months)}-01`, to: to === monthEnd(monthOf(to)) || sameDay > end ? end : sameDay };
}

export function sumDays(days: DayTotals[]) {
  return days.reduce((sum, day) => ({ income: sum.income + day.income, expense: sum.expense + day.expense }), { income: 0, expense: 0 });
}

// Agrupa por día, por semana o por mes según lo largo del periodo, sin saltarse los tramos vacíos.
export function buildSeries(days: DayTotals[], { from, to }: Period): Point[] {
  const length = daysBetween(from, to) + 1;
  const points: Point[] = [];
  let next = 0;
  for (let start = from; start <= to; ) {
    const natural = length <= 14 ? start : length <= 62 ? shiftDay(start, 6) : monthEnd(monthOf(start));
    const end = natural < to ? natural : to;
    const inside: DayTotals[] = [];
    while (next < days.length && days[next]!.date <= end) inside.push(days[next++]!);
    points.push({
      label: length > 62 ? formatMonth(monthOf(start), "short") : formatShortDate(start),
      title: start === end ? formatShortDate(start) : `${formatShortDate(start)} al ${formatShortDate(end)}`,
      ...sumDays(inside),
    });
    start = shiftDay(end, 1);
  }
  return points;
}

// Cómo se va acumulando lo que entra y lo que sale, día por día.
export function buildRunning(days: DayTotals[], { from, to }: Period): Point[] {
  const byDate = new Map(days.map((day) => [day.date, day]));
  let income = 0;
  let expense = 0;
  return Array.from({ length: daysBetween(from, to) + 1 }, (_, index) => {
    const date = shiftDay(from, index);
    income += byDate.get(date)?.income ?? 0;
    expense += byDate.get(date)?.expense ?? 0;
    return { label: formatShortDate(date), title: `Hasta el ${formatShortDate(date)}`, income, expense };
  });
}
