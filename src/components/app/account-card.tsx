import { Banknote, CreditCard, HandCoins, Landmark, Vault, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { ACCOUNT_KIND_NAMES, isDebt, type Account, type AccountKind } from "@/lib/domain";
import { formatMoney } from "@/lib/money";

// El color de cada tarjeta dice qué tipo de cuenta es.
const KINDS: Record<AccountKind, { icon: LucideIcon; paint: string }> = {
  bank: { icon: Landmark, paint: "from-indigo-600 via-blue-600 to-sky-600 text-white" },
  savings: { icon: Vault, paint: "from-emerald-800 via-emerald-700 to-teal-600 text-white" },
  cash: { icon: Banknote, paint: "from-amber-300 via-amber-300 to-orange-400 text-amber-950" },
  credit: { icon: CreditCard, paint: "from-violet-700 via-violet-600 to-fuchsia-500 text-white" },
  loan: { icon: HandCoins, paint: "from-rose-700 via-rose-600 to-orange-500 text-white" },
};

export function AccountCard({ account }: { account: Account }) {
  const { icon: Icon, paint } = KINDS[account.kind];
  const debt = isDebt(account.kind);
  const owed = -account.balance;
  const label = !debt ? "Saldo" : owed < 0 ? "Saldo a favor" : "Debes";
  return (
    <div className={cn("@container relative isolate grid min-h-44 content-between gap-6 overflow-hidden rounded-2xl bg-linear-to-br p-5 shadow-lg shadow-indigo-900/10", paint)}>
      <span aria-hidden="true" className="absolute -right-10 -bottom-16 -z-10 size-44 rounded-full bg-white/15 transition duration-700 group-hover/cuenta:scale-150" />
      <span aria-hidden="true" className="absolute -right-16 bottom-8 -z-10 size-32 rounded-full bg-white/10 transition duration-700 group-hover/cuenta:scale-125" />
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg leading-tight font-extrabold">{account.name}</h2>
          <p className="text-sm">{ACCOUNT_KIND_NAMES[account.kind]}</p>
        </div>
        {account.isPrimary ? <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-slate-900">Principal</span> : null}
        <Icon aria-hidden="true" className="size-6 shrink-0" />
      </div>
      <p>
        <span className="block text-sm">{label}</span>
        <span className="block text-[clamp(1.35rem,10cqi,1.875rem)] leading-tight font-extrabold whitespace-nowrap tabular-nums">
          {formatMoney(debt ? Math.abs(owed) : account.balance, account.currency)}
        </span>
      </p>
    </div>
  );
}
