import { PiggyBank, Wallet } from "lucide-react";
import { Night } from "@/components/app/night";
import { IconBadge } from "@/components/ui/controls";
import { Logo } from "@/components/ui/logo";

const FEATURES = [
  { icon: Wallet, tone: "from-emerald-500 to-teal-400", label: "Cuentas", text: "Un solo saldo, en pesos, dólares o euros" },
  { icon: PiggyBank, tone: "from-amber-400 to-orange-400", label: "Presupuestos", text: "Te avisan antes de pasarte del límite" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Night>
      <div className="m-auto grid w-full max-w-6xl items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
        <div className="cascada grid gap-6">
          <Logo className="text-2xl" />
          <p className="text-3xl leading-tight font-black text-balance sm:text-4xl lg:text-5xl">Mira con claridad a dónde va tu dinero.</p>
          <p className="hidden max-w-xl text-lg text-slate-300 sm:block">Anota lo que ganas y lo que gastas. Lúmina hace las cuentas y te avisa antes de pasarte.</p>
          <ul className="hidden gap-4 sm:grid sm:grid-cols-2">
            {FEATURES.map(({ icon, tone, label, text }) => (
              <li key={label} className="rounded-card border border-white/10 bg-white/8 p-5 transition duration-300 hover:-translate-y-1">
                <p className="flex items-center gap-3 font-extrabold">
                  <IconBadge icon={icon} tone={tone} />
                  {label}
                </p>
                <p className="mt-3 text-slate-200">{text}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="animate-aparecer rounded-card border border-white/10 bg-slate-900/80 p-6 shadow-2xl backdrop-blur sm:p-8">{children}</div>
      </div>
    </Night>
  );
}
