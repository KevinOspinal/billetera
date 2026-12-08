"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { formatMoney, formatShare, type Currency } from "@/lib/money";
import { OTHER_TINT, tintOf } from "@/lib/paint";
import type { CategoryTotal } from "@/lib/queries";

const RADIUS = 40;
const LENGTH = 2 * Math.PI * RADIUS;
const GAP = 1.6;
const SLICES = 5;

type Slice = { key: string; name: string; tint: number; total: number; href: string };

// Las cinco categorías más grandes y el resto junto, para que se pueda leer.
export function Donut({ categories, currency, search }: { categories: CategoryTotal[]; currency: Currency; search: string }) {
  const [selected, setSelected] = useState<string | null>(null);
  const total = categories.reduce((sum, category) => sum + category.total, 0);
  const visible = categories.length > SLICES + 1 ? categories.slice(0, SLICES) : categories;
  const slices: Slice[] = visible.map(({ id, name, tint, total: amount }) => ({ key: String(id), name, tint, total: amount, href: `/transactions?${search}&categoria=${id}` }));
  const rest = total - slices.reduce((sum, slice) => sum + slice.total, 0);
  if (visible.length < categories.length) slices.push({ key: "otras", name: "Las demás", tint: OTHER_TINT, total: rest, href: `/transactions?${search}&tipo=expense` });

  const active = slices.find((slice) => slice.key === selected);
  const offsets = slices.map((_, index) => slices.slice(0, index).reduce((sum, slice) => sum + (slice.total / total) * LENGTH, 0));

  return (
    <div className="my-auto grid items-center gap-6 @md:grid-cols-[minmax(0,14rem)_1fr]">
      <div className="relative mx-auto w-full max-w-56">
        <svg aria-hidden="true" viewBox="0 0 100 100" className="abanico block -rotate-90">
          {slices.map((slice, index) => {
            const length = (slice.total / total) * LENGTH;
            return (
              <circle
                key={slice.key}
                cx="50"
                cy="50"
                r={RADIUS}
                fill="none"
                strokeWidth={slice.key === selected ? 15 : 12}
                strokeDasharray={`${slices.length > 1 ? Math.max(length - GAP, 0.8) : length} ${LENGTH}`}
                strokeDashoffset={-offsets[index]!}
                className={cn("transition-all duration-200", tintOf(slice.tint).stroke, selected && slice.key !== selected && "opacity-30")}
                onPointerEnter={() => setSelected(slice.key)}
                onPointerLeave={() => setSelected(null)}
              />
            );
          })}
        </svg>
        <p className="pointer-events-none absolute inset-0 m-auto grid h-fit w-[62%] justify-items-center text-center">
          <span className="line-clamp-1 text-sm text-suave">{active?.name ?? "Total"}</span>
          <span className="text-lg font-extrabold tabular-nums">{formatMoney(active?.total ?? total, currency)}</span>
        </p>
      </div>
      <ul className="grid gap-1">
        {slices.map((slice) => (
          <li key={slice.key}>
            <Link
              href={slice.href}
              onPointerEnter={() => setSelected(slice.key)}
              onPointerLeave={() => setSelected(null)}
              onFocus={() => setSelected(slice.key)}
              onBlur={() => setSelected(null)}
              className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition hover:bg-hundido"
            >
              <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", tintOf(slice.tint).dot)} />
              <span className="min-w-0 flex-1 truncate">{slice.name}</span>
              <span className="font-bold tabular-nums">{formatMoney(slice.total, currency)}</span>
              <span className="w-9 text-right text-suave tabular-nums">{formatShare(slice.total, total)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
