"use client";

import { ShoppingBag } from "lucide-react";
import { useState } from "react";
import { CategoryBars } from "@/components/charts/category-bars";
import { Heading } from "@/components/ui/controls";
import type { Currency } from "@/lib/money";
import type { CategoryTotal } from "@/lib/queries";

type Tab = { label: string; empty: string; search: string; categories: CategoryTotal[] };

export function ExpenseTabs({ tabs, currency }: { tabs: Tab[]; currency: Currency }) {
  const [selected, setSelected] = useState(0);
  const { categories, search, empty } = tabs[selected]!;
  return (
    <>
      <Heading
        icon={ShoppingBag}
        tone="from-amber-400 to-orange-400"
        action={
          <div role="group" aria-label="Periodo" className="flex rounded-full bg-hundido p-1">
            {tabs.map(({ label }, index) => (
              <button
                key={label}
                type="button"
                aria-pressed={index === selected}
                onClick={() => setSelected(index)}
                className="min-h-8 rounded-full px-3 text-xs font-bold text-suave transition aria-pressed:bg-papel aria-pressed:text-texto aria-pressed:shadow-sm pointer-coarse:min-h-10"
              >
                {label}
              </button>
            ))}
          </div>
        }
      >
        Resumen de gastos
      </Heading>
      {categories.length ? <CategoryBars key={selected} categories={categories} currency={currency} search={search} limit={5} /> : <p className="text-sm text-suave">{empty}</p>}
    </>
  );
}
