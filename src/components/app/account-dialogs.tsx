"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { createAccount, makePrimary, removeAccount, restoreAccount, saveRate, updateAccount } from "@/actions";
import { Button, Card, Field, Select, buttonClass, fieldClass } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/dialog";
import { DeleteButton, FormActions, FormError, useAction, useToast } from "@/components/ui/form";
import { MoneyInput } from "@/components/ui/money-input";
import { ACCOUNT_KINDS, ACCOUNT_KIND_NAMES, isDebt, type Account, type AccountKind } from "@/lib/domain";
import { CURRENCIES, CURRENCY_NAMES, formatMoney, type Currency } from "@/lib/money";
import { AccountCard } from "./account-card";
import { ComposeButton } from "./composer";

type NewProps = { baseCurrency: Currency; knownRates: Currency[] };

export function NewAccountForm({ baseCurrency, knownRates, onDone }: NewProps & { onDone?: () => void }) {
  const toast = useToast();
  const [kind, setKind] = useState<AccountKind>("bank");
  const [currency, setCurrency] = useState(baseCurrency);
  const { pending, problem, submit } = useAction(createAccount, () => {
    toast("Cuenta creada", true);
    onDone?.();
  });

  return (
    <form onSubmit={submit} className="grid gap-5">
      <Field label="Nombre">
        <input name="name" required maxLength={40} data-autofocus placeholder="Mi banco" className={fieldClass} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Tipo">
          <Select name="kind" value={kind} onChange={(event) => setKind(event.target.value as AccountKind)}>
            {ACCOUNT_KINDS.map((option) => (
              <option key={option} value={option}>
                {ACCOUNT_KIND_NAMES[option]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Moneda">
          <Select name="currency" value={currency} onChange={(event) => setCurrency(event.target.value as Currency)}>
            {CURRENCIES.map((option) => (
              <option key={option} value={option}>
                {CURRENCY_NAMES[option]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label={isDebt(kind) ? "¿Cuánto debes hoy?" : "¿Cuánto tienes hoy?"}>
        <MoneyInput name="balance" />
      </Field>
      {currency !== baseCurrency && !knownRates.includes(currency) ? (
        <Field label={`¿Cuánto vale hoy 1 ${currency} en ${baseCurrency}?`} hint="Se usa para sumar todas tus cuentas. Puedes cambiarla cuando quieras.">
          <MoneyInput name="rate" required />
        </Field>
      ) : null}
      <FormError>{problem.error}</FormError>
      <FormActions pending={pending} onCancel={onDone}>
        Crear cuenta
      </FormActions>
    </form>
  );
}

export function NewAccountButton(props: NewProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        Nueva cuenta
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Nueva cuenta">
        <NewAccountForm {...props} onDone={() => setOpen(false)} />
      </Dialog>
    </>
  );
}

function EditAccountForm({ account, onDone }: { account: Account; onDone: () => void }) {
  const toast = useToast();
  const { pending, problem, submit } = useAction(updateAccount, () => {
    toast("Cuenta actualizada");
    onDone();
  });
  const current = formatMoney(Math.abs(account.balance), account.currency);

  return (
    <div className="grid gap-5">
      <form onSubmit={submit} className="grid gap-5">
        <input type="hidden" name="id" value={account.id} />
        <Field label="Nombre">
          <input name="name" required maxLength={40} defaultValue={account.name} className={fieldClass} />
        </Field>
        <Field
          label={isDebt(account.kind) ? "Corregir lo que debes (opcional)" : "Corregir el saldo (opcional)"}
          hint={`Lúmina calcula ${current}. Escribe la cifra de tu banco solo si no coincide.`}
        >
          <MoneyInput name="realBalance" placeholder="Déjalo vacío si está bien" />
        </Field>
        <FormError>{problem.error}</FormError>
        <FormActions pending={pending} onCancel={onDone}>
          Guardar cambios
        </FormActions>
      </form>
      <DeleteButton
        action={removeAccount}
        id={account.id}
        label={account.hasMovements ? "Archivar cuenta" : "Eliminar cuenta"}
        question={
          account.hasMovements
            ? "Dejará de aparecer y de sumar en tus totales. Sus movimientos se conservan y puedes recuperarla."
            : "No tiene movimientos, así que se eliminará del todo."
        }
        onDone={() => {
          toast(account.hasMovements ? "Cuenta archivada" : "Cuenta eliminada");
          onDone();
        }}
      />
    </div>
  );
}

function PrimaryButton({ account }: { account: Account }) {
  const toast = useToast();
  const { pending, submit } = useAction(makePrimary, () => toast(`${account.name} es tu cuenta principal`));
  return (
    <form onSubmit={submit}>
      <input type="hidden" name="id" value={account.id} />
      <Button type="submit" size="sm" variant="ghost" disabled={pending}>
        Marcar principal
      </Button>
    </form>
  );
}

export function AccountTile({ account, canTransfer }: { account: Account; canTransfer: boolean }) {
  const [open, setOpen] = useState(false);
  const debt = isDebt(account.kind);
  return (
    <Card className="group/cuenta grid content-start gap-4 p-3! transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-4!">
      <AccountCard account={account} />
      <div className="flex flex-wrap gap-2">
        {canTransfer ? (
          <ComposeButton kind="transfer" {...(debt ? { to: account.id } : { from: account.id })} className={buttonClass({ size: "sm" })}>
            {debt ? "Abonar" : "Transferir"}
          </ComposeButton>
        ) : null}
        <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
          Editar<span className="sr-only"> {account.name}</span>
        </Button>
        <Link href={`/transactions?cuenta=${account.id}`} className={buttonClass({ size: "sm", variant: "ghost" })}>
          Ver movimientos
        </Link>
        {account.isPrimary ? null : <PrimaryButton account={account} />}
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} title="Editar cuenta" subtitle={account.name}>
        <EditAccountForm account={account} onDone={() => setOpen(false)} />
      </Dialog>
    </Card>
  );
}

export function RestoreButton({ account }: { account: Account }) {
  const toast = useToast();
  const { pending, problem, submit } = useAction(restoreAccount, () => toast("Cuenta recuperada"));
  return (
    <form onSubmit={submit} className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <input type="hidden" name="id" value={account.id} />
      <span className="font-semibold">
        {account.name} <span className="font-normal text-suave tabular-nums">{formatMoney(account.balance, account.currency)}</span>
      </span>
      <button disabled={pending} className={buttonClass({ variant: "ghost" })}>
        Recuperar<span className="sr-only"> {account.name}</span>
      </button>
      <FormError>{problem.error}</FormError>
    </form>
  );
}

export function RateForm({ currency, rate, baseCurrency }: { currency: Currency; rate: number; baseCurrency: Currency }): ReactNode {
  const toast = useToast();
  const { pending, problem, submit } = useAction(saveRate, () => toast("Tasa actualizada"));
  return (
    <form onSubmit={submit} className="grid gap-3">
      <input type="hidden" name="currency" value={currency} />
      <div className="flex items-end gap-2">
        <Field label={`1 ${currency} vale, en ${baseCurrency}`} className="flex-1">
          <MoneyInput name="rate" required defaultValue={String(Math.round(rate * 100) / 100)} />
        </Field>
        <button disabled={pending} className={buttonClass({ variant: "ghost" })}>
          Guardar
        </button>
      </div>
      <FormError>{problem.error}</FormError>
    </form>
  );
}
