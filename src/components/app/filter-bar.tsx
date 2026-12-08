"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Card, Field, Select, fieldClass } from "@/components/ui/controls";
import { cn } from "@/lib/cn";

type Option = { id: number; name: string };
export type FilterValues = { buscar?: string; tipo?: string; categoria: string; cuenta: string; desde: string; hasta: string };
type Props = { values: FilterValues; presets: { label: string; from: string; to: string }[]; today: string; accounts: Option[]; categories: Option[] };

const toSearch = (values: Partial<FilterValues>) => new URLSearchParams(Object.entries(values).filter(([, value]) => value)).toString();

// Los filtros viven en la dirección de la página: se pueden guardar y deshacer con "atrás".
// `buscar` y `tipo` solo se muestran si la página los usa.
export function FilterBar({ values, presets, today, accounts, categories }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const applied = toSearch(values);
  const [seen, setSeen] = useState(applied);
  const [draft, setDraft] = useState(values);

  // Al cambiar la dirección (un atajo, "atrás"), los campos muestran lo que está aplicado.
  if (seen !== applied) {
    setSeen(applied);
    setDraft(values);
  }

  function change(name: keyof FilterValues, value: string, wait = 0) {
    const next = { ...draft, [name]: value };
    setDraft(next);
    clearTimeout(timer.current);
    // Mientras se escribe el año, la fecha pasa por valores como 0202.
    if (name !== "buscar" && /^0/.test(value)) return;
    timer.current = setTimeout(() => startTransition(() => router.push(`${pathname}?${toSearch(next)}`, { scroll: false })), wait);
  }

  const chip = (active: boolean) =>
    cn("inline-flex min-h-9 items-center rounded-full border px-3.5 text-xs font-bold transition active:scale-95 pointer-coarse:min-h-11", active ? "brillo border-transparent" : "border-linea text-suave hover:bg-hundido hover:text-texto");
  const select = (name: "categoria" | "cuenta", label: string, options: Option[]) => (
    <Field label={label}>
      <Select value={draft[name]} onChange={(event) => change(name, event.target.value)}>
        <option value="">Todas</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </Select>
    </Field>
  );
  const date = (name: "desde" | "hasta", label: string) => (
    <Field label={label}>
      <input type="date" min="2000-01-01" max={today} value={draft[name]} onChange={(event) => change(name, event.target.value, 500)} className={fieldClass} />
    </Field>
  );
  const isAll = !Object.values(values).some(Boolean);

  return (
    <Card>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          change("buscar", draft.buscar ?? "");
        }}
        className={cn("grid gap-5 transition-opacity", pending && "opacity-60")}
      >
        <div className="flex flex-wrap gap-2">
          {values.tipo === undefined ? null : (
            <Link href={pathname} scroll={false} aria-current={isAll || undefined} className={chip(isAll)}>
              Todo
            </Link>
          )}
          {presets.map(({ label, from, to }) => {
            const active = values.desde === from && values.hasta === to;
            return (
              <Link key={label} href={`${pathname}?${toSearch({ ...values, desde: from, hasta: to })}`} scroll={false} aria-current={active || undefined} className={chip(active)}>
                {label}
              </Link>
            );
          })}
        </div>
        <div className={cn("grid gap-4 @md:grid-cols-2", values.tipo === undefined ? "@3xl:grid-cols-4" : "@2xl:grid-cols-3 @5xl:grid-cols-6")}>
          {values.buscar === undefined ? null : (
            <Field label="Buscar">
              <input type="search" maxLength={60} value={draft.buscar} onChange={(event) => change("buscar", event.target.value, 400)} placeholder="Concepto" className={fieldClass} />
            </Field>
          )}
          {values.tipo === undefined ? null : (
            <Field label="Tipo">
              <Select value={draft.tipo} onChange={(event) => change("tipo", event.target.value)}>
                <option value="">Todos</option>
                <option value="income">Ingreso</option>
                <option value="expense">Gasto</option>
                <option value="transfer">Transferencia</option>
              </Select>
            </Field>
          )}
          {select("categoria", "Categoría", categories)}
          {select("cuenta", "Cuenta", accounts)}
          {date("desde", "Desde")}
          {date("hasta", "Hasta")}
        </div>
      </form>
    </Card>
  );
}
