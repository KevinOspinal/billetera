import Link from "next/link";
import { CategoryIcon } from "@/components/ui/category-icon";
import { cn } from "@/lib/cn";
import { formatMoney, formatShare, type Currency } from "@/lib/money";
import { tintOf } from "@/lib/paint";
import type { CategoryTotal } from "@/lib/queries";

export function CategoryBars({ categories, currency, search, limit }: { categories: CategoryTotal[]; currency: Currency; search: string; limit?: number }) {
  const total = categories.reduce((sum, category) => sum + category.total, 0);
  return (
    <ul className="-mx-2 grid gap-1">
      {categories.slice(0, limit).map((category) => {
        return (
          <li key={category.id}>
            <Link href={`/transactions?${search}&categoria=${category.id}`} className="flex items-center gap-3 rounded-2xl p-2 transition hover:bg-hundido">
              <CategoryIcon {...category} />
              <span className="grid min-w-0 flex-1 gap-2 text-sm">
                <span className="flex justify-between gap-3">
                  <span className="truncate font-bold">{category.name}</span>
                  <span className="font-bold tabular-nums">{formatMoney(category.total, currency)}</span>
                </span>
                <span className="flex items-center gap-3">
                  <span aria-hidden="true" className="h-2.5 flex-1 overflow-hidden rounded-full bg-linea">
                    <span className={cn("block h-full min-w-2 animate-crecer rounded-full bg-linear-to-r", tintOf(category.tint).bar)} style={{ width: `${(category.total / total) * 100}%` }} />
                  </span>
                  <span className="w-9 text-right text-suave tabular-nums">{formatShare(category.total, total)}</span>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
