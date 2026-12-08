"use client";

import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/cn";
import { formatMoney, type Currency } from "@/lib/money";
import type { Point } from "@/lib/periods";

const SERIES = [
  { key: "income", label: "Ingresos", color: "var(--color-indigo-500)", dot: "bg-indigo-500" },
  { key: "expense", label: "Gastos", color: "var(--color-rose-500)", dot: "bg-rose-500" },
] as const;

// Redondea hacia arriba a 1, 2 o 5 por una potencia de diez para que el eje tenga cifras limpias.
function niceStep(max: number) {
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  return ([1, 2, 5, 10].find((factor) => factor * power >= rough) ?? 10) * power;
}

// Curva suave que nunca pasa por encima ni por debajo de los datos.
function curve(points: { x: number; y: number }[]) {
  return points.reduce((path, point, index) => {
    if (!index) return `M${point.x},${point.y}`;
    const previous = points[index - 1]!;
    const middle = (previous.x + point.x) / 2;
    return `${path}C${middle},${previous.y} ${middle},${point.y} ${point.x},${point.y}`;
  }, "");
}

export function AreaChart({ points, currency, label }: { points: Point[]; currency: Currency; label: string }) {
  const id = useId();
  const [selected, setSelected] = useState<number | null>(null);
  const last = points.length - 1;
  const max = Math.max(...points.flatMap((point) => [point.income, point.expense]));

  if (!max) return <p className="grid h-72 place-items-center rounded-2xl bg-hundido p-6 text-center text-sm text-suave">Aún no hay ingresos ni gastos en este periodo.</p>;

  const step = niceStep(max);
  const ticks = Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step);
  const top = ticks.at(-1)!;
  const x = (index: number) => (last ? (index / last) * 100 : 50);
  const y = (value: number) => 100 - (value / top) * 100;
  const labelEvery = Math.ceil(points.length / 6);
  const active = selected === null ? null : points[selected];

  function handlePointer(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    setSelected(Math.min(Math.max(Math.round(((event.clientX - box.left) / box.width) * last), 0), last));
  }

  function handleKey(event: KeyboardEvent) {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (event.key === "Escape") setSelected(null);
    if (!move) return;
    event.preventDefault();
    setSelected((value) => (value === null ? last : Math.min(Math.max(value + move, 0), last)));
  }

  return (
    <figure>
      <div className="rounded-2xl bg-linear-to-br from-indigo-100/80 via-sky-50 to-rose-100/70 p-4 sm:p-5 dark:from-indigo-400/15 dark:via-sky-400/5 dark:to-rose-400/10">
        <div className="grid grid-cols-[auto_1fr] gap-x-3 pr-4 text-xs text-suave">
          <div aria-hidden="true" className="relative h-56 w-12 text-right tabular-nums">
            {ticks.map((tick) => (
              <span key={tick} className="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ top: `${y(tick)}%` }}>
                {formatMoney(tick, currency, { compact: true })}
              </span>
            ))}
          </div>
          <div
            role="group"
            tabIndex={0}
            aria-label={`${label}. Usa las flechas para recorrer la gráfica.`}
            className="relative h-56 touch-pan-y rounded-sm"
            onPointerMove={handlePointer}
            onPointerDown={handlePointer}
            onPointerLeave={() => setSelected(null)}
            onKeyDown={handleKey}
            onBlur={() => setSelected(null)}
          >
            {ticks.map((tick) => (
              <span key={tick} aria-hidden="true" className="absolute inset-x-0 h-px bg-slate-900/8 dark:bg-white/10" style={{ top: `${y(tick)}%` }} />
            ))}
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full animate-dibujar overflow-visible">
              {SERIES.map(({ key, color }) => {
                const line = curve(points.map((point, index) => ({ x: x(index), y: y(point[key]) })));
                return last ? (
                  <g key={key}>
                    <linearGradient id={`${id}-${key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop stopColor={color} stopOpacity=".4" />
                      <stop offset="1" stopColor={color} stopOpacity="0" />
                    </linearGradient>
                    <path d={`${line}V100H0Z`} fill={`url(#${id}-${key})`} />
                    <path d={line} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  </g>
                ) : null;
              })}
            </svg>
            {active ? <span aria-hidden="true" className="absolute inset-y-0 w-px bg-texto/40" style={{ left: `${x(selected!)}%` }} /> : null}
            {SERIES.map(({ key, dot }) => (
              <span
                key={key}
                aria-hidden="true"
                className={cn("absolute size-3 -translate-1/2 rounded-full ring-2 ring-papel", dot)}
                style={{ left: `${x(selected ?? last)}%`, top: `${y(points[selected ?? last]![key])}%` }}
              />
            ))}
            <div aria-live="polite">
              {active ? (
                <div
                  className={cn("pointer-events-none absolute top-0 z-10 w-max rounded-xl border border-linea bg-papel px-3 py-2 shadow-xl", x(selected!) > 50 ? "-translate-x-[calc(100%+.75rem)]" : "translate-x-3")}
                  style={{ left: `${x(selected!)}%` }}
                >
                  <p className="mb-1 font-bold text-texto">{active.title}</p>
                  {SERIES.map(({ key, label: name, dot }) => (
                    <p key={key} className="flex items-center gap-2">
                      <span aria-hidden="true" className={cn("size-2 rounded-full", dot)} />
                      {name}
                      <span className="ml-auto pl-3 font-bold text-texto tabular-nums">{formatMoney(active[key], currency)}</span>
                    </p>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
          <span />
          <div aria-hidden="true" className="relative mt-3 h-4">
            {points.map((point, index) =>
              (last - index) % labelEvery === 0 ? (
                <span key={index} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${x(index)}%` }}>
                  {point.label}
                </span>
              ) : null
            )}
          </div>
        </div>
      </div>
      <figcaption className="mt-4 flex gap-5 text-sm text-suave">
        {SERIES.map(({ key, label: name, dot }) => (
          <span key={key} className="flex items-center gap-2">
            <span aria-hidden="true" className={cn("size-2.5 rounded-full", dot)} />
            {name}
          </span>
        ))}
      </figcaption>
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <tbody>
            {points.map((point, index) => (
              <tr key={index}>
                <th scope="row">{point.title}</th>
                <td>Ingresos {formatMoney(point.income, currency)}</td>
                <td>Gastos {formatMoney(point.expense, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
