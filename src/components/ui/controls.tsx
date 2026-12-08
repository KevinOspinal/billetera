import { ChevronDown, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

const VARIANTS = {
  primary: "brillo shadow-md shadow-blue-600/25 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-600/35",
  ghost: "border border-linea bg-papel text-texto hover:bg-hundido",
  danger: "bg-rose-600 text-white hover:bg-rose-700",
};
const SIZES = {
  md: "min-h-11 px-5 text-sm",
  sm: "min-h-9 px-4 text-xs pointer-coarse:min-h-11",
};

type ButtonStyle = { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES; className?: string };

export const buttonClass = ({ variant = "primary", size = "md", className }: ButtonStyle = {}) =>
  cn("inline-flex items-center justify-center gap-2 rounded-full font-bold whitespace-nowrap transition duration-200 active:scale-95 disabled:opacity-60", VARIANTS[variant], SIZES[size], className);

export function Button({ variant, size, className, ...props }: ComponentProps<"button"> & ButtonStyle) {
  return <button type="button" className={buttonClass({ variant, size, className })} {...props} />;
}

export const fieldClass =
  "min-h-11 w-full rounded-xl border border-slate-300 bg-papel px-3.5 text-base text-texto transition placeholder:text-suave focus:border-sky-500 focus:ring-3 focus:ring-sky-500/20 focus:outline-none sm:text-sm dark:border-slate-600";

export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cn("grid content-start gap-1.5", className)}>
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint ? <span className="text-sm text-suave">{hint}</span> : null}
    </label>
  );
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <span className={cn("relative block", className)}>
      <select className={cn(fieldClass, "appearance-none truncate pr-10")} {...props}>
        {children}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-suave" />
    </span>
  );
}

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("@container rounded-card border border-linea bg-papel p-5 shadow-lg shadow-indigo-900/5 sm:p-6", className)} {...props} />;
}

// Cuadro de color con un icono blanco. `tone` es un degradado: "from-sky-500 to-cyan-400".
export function IconBadge({ icon: Icon, tone, className = "size-10 rounded-xl" }: { icon: LucideIcon; tone: string; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("grid shrink-0 place-items-center bg-linear-to-br text-white shadow-sm", tone, className)}>
      <Icon className="size-1/2" strokeWidth={2.25} />
    </span>
  );
}

type HeadingProps = { eyebrow?: string; children: ReactNode; action?: ReactNode; icon?: LucideIcon; tone?: string };

export function Heading({ eyebrow, children, action, icon, tone = "from-indigo-500 to-sky-500" }: HeadingProps) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div className="flex items-center gap-3">
        {icon ? <IconBadge icon={icon} tone={tone} /> : null}
        <div>
          {eyebrow ? <p className="text-sm text-suave">{eyebrow}</p> : null}
          <h2 className="text-lg leading-tight font-extrabold">{children}</h2>
        </div>
      </div>
      {action}
    </div>
  );
}

// Casilla de color para una cifra dentro de una tarjeta.
export function Figure({ label, value, note, className, tone = "bg-hundido" }: { label: string; value: ReactNode; note?: ReactNode; className?: string; tone?: string }) {
  return (
    <div className={cn("rounded-2xl p-4", tone)}>
      <dt className="rotulo text-suave">{label}</dt>
      <dd className={cn("mt-1 text-xl font-extrabold tabular-nums sm:text-2xl", className)}>{value}</dd>
      {note ? <dd className="mt-1 text-sm text-suave">{note}</dd> : null}
    </div>
  );
}

export const incomeText = "text-emerald-800 dark:text-emerald-300";
export const expenseText = "text-rose-700 dark:text-rose-300";

// Fondos suaves para las casillas.
export const soft = {
  sky: "bg-sky-100 dark:bg-sky-400/10",
  green: "bg-emerald-100 dark:bg-emerald-400/10",
  rose: "bg-rose-100 dark:bg-rose-400/10",
  amber: "bg-amber-100 dark:bg-amber-400/10",
  violet: "bg-violet-100 dark:bg-violet-400/10",
};
