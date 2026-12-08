"use client";

import Link from "next/link";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { deleteMovement, saveMovement } from "@/actions";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Field, Select, buttonClass, fieldClass } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/dialog";
import { DeleteButton, FormActions, FormError, useAction, useToast } from "@/components/ui/form";
import { MoneyInput } from "@/components/ui/money-input";
import { cn } from "@/lib/cn";
import { shiftDay } from "@/lib/dates";
import type { Account, Category, Movement, MovementKind } from "@/lib/domain";
import { formatMoney, type Currency } from "@/lib/money";

type AccountOption = Pick<Account, "id" | "name" | "currency"> & { balance?: number };
type CategoryOption = Pick<Category, "id" | "name" | "kind" | "icon" | "tint">;

const KINDS: Record<MovementKind, { label: string; saved: string }> = {
  expense: { label: "Gasto", saved: "Gasto guardado" },
  income: { label: "Ingreso", saved: "Ingreso guardado" },
  transfer: { label: "Transferencia", saved: "Transferencia guardada" },
};

// Un movimiento para editar, o por dónde empezar uno nuevo.
type Start = { movement?: Movement; kind?: MovementKind; from?: number; to?: number };
type Composer = { openComposer: (start?: Start) => void };
const ComposerContext = createContext<Composer>({ openComposer: () => {} });
export const useComposer = () => useContext(ComposerContext);

type ProviderProps = { accounts: AccountOption[]; categories: CategoryOption[]; today: string; children: ReactNode };

// Registrar está a un clic desde cualquier pantalla, y la misma ventana sirve para editar.
export function ComposerProvider({ accounts, categories, today, children }: ProviderProps) {
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState<Start>({});

  const value = useMemo<Composer>(
    () => ({
      openComposer: (next = {}) => {
        setStart(next);
        setOpen(true);
      },
    }),
    []
  );

  return (
    <ComposerContext value={value}>
      {children}
      <Dialog open={open} onClose={() => setOpen(false)} title={start.movement ? "Editar movimiento" : "Registrar nuevo movimiento"}>
        {accounts.length || start.movement ? (
          <MovementForm {...{ start, accounts, categories, today }} onDone={() => setOpen(false)} />
        ) : (
          <div className="space-y-5">
            <p>Primero crea una cuenta: tu banco, tu efectivo o una tarjeta. Así Lúmina sabe de dónde sale el dinero.</p>
            <Link href="/accounts" onClick={() => setOpen(false)} className={buttonClass()}>
              Crear mi primera cuenta
            </Link>
          </div>
        )}
      </Dialog>
    </ComposerContext>
  );
}

function MovementForm({ start, accounts, categories, today, onDone }: Omit<ProviderProps, "children"> & { start: Start; onDone: () => void }) {
  const toast = useToast();
  const { movement } = start;
  const [kind, setKind] = useState<MovementKind>(movement?.kind ?? start.kind ?? "expense");
  const { pending, problem, submit, clear } = useAction(saveMovement, () => {
    if (movement) toast("Cambios guardados");
    else toast(KINDS[kind].saved, true);
    onDone();
  });

  // Al editar, la cuenta o categoría original sigue disponible aunque esté archivada.
  const accountOptions = withMissing(accounts, [
    movement && { id: movement.accountId, name: movement.accountName, currency: movement.currency },
    movement?.toAccountId ? { id: movement.toAccountId, name: movement.toAccountName!, currency: movement.toCurrency! } : undefined,
  ]);
  const categoryOptions = withMissing(categories, [
    movement?.categoryId
      ? { id: movement.categoryId, name: movement.categoryName!, kind: movement.kind as "income" | "expense", icon: movement.categoryIcon!, tint: movement.categoryTint! }
      : undefined,
  ]).filter((category) => category.kind === kind);

  const [from, setFrom] = useState(movement?.accountId ?? start.from ?? (accountOptions.find((account) => account.id !== start.to) ?? accountOptions[0]!).id);
  const [to, setTo] = useState(movement?.toAccountId ?? start.to ?? null);
  const [date, setDate] = useState(movement?.occurredOn ?? today);

  const targets = accountOptions.filter((account) => account.id !== from);
  const target = targets.find((account) => account.id === to) ?? targets[0];
  const currencyOf = (id?: number): Currency | undefined => accountOptions.find((account) => account.id === id)?.currency;
  const crossCurrency = kind === "transfer" && target && target.currency !== currencyOf(from);

  return (
    <div className="grid gap-5">
      {/* Cualquier cambio descarta el aviso anterior: la confirmación solo vale para lo que se vio. */}
      <form onSubmit={submit} onChange={clear} className="grid gap-5">
        {movement ? <input type="hidden" name="id" value={movement.id} /> : null}

        <fieldset>
          <legend className="sr-only">Tipo de movimiento</legend>
          <div className="grid grid-cols-[1fr_1fr_1.3fr] gap-1 rounded-full bg-hundido p-1">
            {(Object.keys(KINDS) as MovementKind[]).map((option) => (
              <label
                key={option}
                className="grid min-h-10 place-items-center rounded-full text-sm font-bold text-suave transition has-checked:bg-blue-600 has-checked:text-white has-checked:shadow-md has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-sky-500"
              >
                <input type="radio" name="kind" value={option} checked={option === kind} onChange={() => setKind(option)} className="sr-only" />
                {KINDS[option].label}
              </label>
            ))}
          </div>
        </fieldset>

        <Field label={`Monto (${currencyOf(from)})`}>
          <MoneyInput
            bare
            data-autofocus
            required
            name="amount"
            defaultValue={movement ? String(movement.amount) : ""}
            className="min-h-16 w-full rounded-2xl border border-slate-300 bg-papel px-4 text-3xl font-extrabold tabular-nums transition placeholder:text-suave/60 focus:border-sky-500 focus:ring-3 focus:ring-sky-500/20 focus:outline-none dark:border-slate-600"
          />
        </Field>

        {kind === "transfer" ? (
          targets.length ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <AccountSelect label="Desde" name="accountId" options={accountOptions} value={from} onChange={setFrom} />
              <AccountSelect label="Hacia" name="toAccountId" options={targets} value={target!.id} onChange={setTo} />
              {crossCurrency ? (
                <Field label={`¿Cuánto llegó en ${target.currency}?`} className="sm:col-span-2">
                  <MoneyInput key={target.currency} required name="toAmount" defaultValue={movement?.toAmount ? String(movement.toAmount) : ""} />
                </Field>
              ) : null}
            </div>
          ) : (
            <p className="rounded-2xl bg-hundido p-4 text-sm">Necesitas al menos dos cuentas para transferir. Crea otra en Cuentas.</p>
          )
        ) : (
          <fieldset key={kind}>
            <legend className="mb-1.5 text-sm font-medium">Categoría</legend>
            <div className="-mx-1 grid grid-cols-4 gap-1 sm:grid-cols-5">
              {categoryOptions.map((category) => (
                <label
                  key={category.id}
                  className="flex flex-col items-center gap-1.5 rounded-2xl border border-transparent py-2 text-center text-xs leading-tight font-semibold tracking-tight transition duration-200 ease-salto hover:bg-hundido has-checked:scale-105 has-checked:border-sky-500 has-checked:bg-sky-500/10 has-focus-visible:outline-2 has-focus-visible:outline-sky-500"
                >
                  <input type="radio" required name="categoryId" value={category.id} defaultChecked={category.id === movement?.categoryId} className="sr-only" />
                  <CategoryIcon {...category} />
                  <span className="w-full wrap-break-word">{category.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          {kind === "transfer" ? null : <AccountSelect label="Cuenta" name="accountId" options={accountOptions} value={from} onChange={setFrom} />}
          <div className="grid content-start gap-1.5">
            <div className="flex items-baseline justify-between">
              <label htmlFor="occurredOn" className="text-sm font-medium">
                Fecha
              </label>
              <span className="flex gap-3 text-sm">
                {[
                  ["Ayer", shiftDay(today, -1)],
                  ["Hoy", today],
                ].map(([label, value]) => (
                  <button key={label} type="button" aria-pressed={date === value} onClick={() => setDate(value!)} className={cn("relative after:absolute after:-inset-2", date === value ? "font-semibold text-sky-700 dark:text-sky-400" : "text-suave hover:text-texto")}>
                    {label}
                  </button>
                ))}
              </span>
            </div>
            <input id="occurredOn" type="date" name="occurredOn" required min="2000-01-01" max={today} value={date} onChange={(event) => setDate(event.target.value)} className={fieldClass} />
          </div>
          <Field label="Concepto (opcional)" className={kind === "transfer" ? undefined : "sm:col-span-2"}>
            <input name="description" maxLength={120} defaultValue={movement?.description} placeholder="Descripción" className={fieldClass} />
          </Field>
        </div>

        <FormError>{problem.error}</FormError>
        {problem.warning ? (
          <div role="alert" className="grid gap-3 rounded-2xl bg-amber-100 p-4 text-sm text-amber-950">
            <p className="font-medium">{problem.warning} ¿Lo guardamos así?</p>
            <button name="confirmed" value="1" disabled={pending} className="min-h-11 rounded-full bg-amber-950 px-5 font-semibold text-white">
              Sí, guardar de todos modos
            </button>
          </div>
        ) : (
          <FormActions pending={pending} disabled={kind === "transfer" && !targets.length} onCancel={onDone}>
            {movement ? "Guardar cambios" : "Guardar movimiento"}
          </FormActions>
        )}
      </form>

      {movement ? (
        <DeleteButton
          action={deleteMovement}
          id={movement.id}
          label="Borrar movimiento"
          question="Se borrará y el saldo de la cuenta se ajustará solo. No se puede deshacer."
          onDone={() => {
            toast("Movimiento borrado");
            onDone();
          }}
        />
      ) : null}
    </div>
  );
}

function withMissing<T extends { id: number }>(options: T[], extra: (T | undefined)[]) {
  const missing = extra.filter((item): item is T => item !== undefined && !options.some((option) => option.id === item.id));
  return [...options, ...missing];
}

type SelectProps = { label: string; name: string; options: AccountOption[]; value: number; onChange: (id: number) => void };

function AccountSelect({ label, options, value, onChange, name }: SelectProps) {
  const selected = options.find((account) => account.id === value);
  return (
    <Field label={label} hint={selected?.balance === undefined ? undefined : `Saldo: ${formatMoney(selected.balance, selected.currency)}`}>
      <Select name={name} value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {options.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name} ({account.currency})
          </option>
        ))}
      </Select>
    </Field>
  );
}

export function ComposeButton({ children, className, ...start }: Omit<Start, "movement"> & { children: ReactNode; className?: string }) {
  const { openComposer } = useComposer();
  return (
    <button type="button" onClick={() => openComposer(start)} className={className}>
      {children}
    </button>
  );
}
