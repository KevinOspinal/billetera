"use client";

import { useState } from "react";
import { removeBudget, saveBudget } from "@/actions";
import { BudgetMeter } from "@/components/charts/budget-meter";
import { Button, Card, Field, Select } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/dialog";
import { DeleteButton, FormActions, FormError, useAction, useToast } from "@/components/ui/form";
import { MoneyInput } from "@/components/ui/money-input";
import { formatMoney, type Currency } from "@/lib/money";
import type { Budget } from "@/lib/queries";

export type BudgetOption = { id: number; name: string; lastMonth: number };

function BudgetForm({ budget, options, currency, onDone }: { budget?: Budget; options: BudgetOption[]; currency: Currency; onDone: () => void }) {
  const toast = useToast();
  const [categoryId, setCategoryId] = useState(budget?.categoryId ?? options[0]?.id);
  const lastMonth = options.find((option) => option.id === categoryId)?.lastMonth;
  const { pending, problem, submit } = useAction(saveBudget, () => {
    toast("Presupuesto guardado", !budget);
    onDone();
  });

  return (
    <div className="grid gap-5">
      <form onSubmit={submit} className="grid gap-5">
        {budget ? (
          <input type="hidden" name="categoryId" value={budget.categoryId} />
        ) : (
          <Field label="Categoría">
            <Select name="categoryId" value={categoryId} onChange={(event) => setCategoryId(Number(event.target.value))}>
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label={`Límite mensual (${currency})`} hint={lastMonth ? `El mes pasado gastaste ${formatMoney(lastMonth, currency)}.` : "El límite se repite solo cada mes."}>
          <MoneyInput name="amount" required data-autofocus defaultValue={budget ? String(budget.limit) : ""} />
        </Field>
        <FormError>{problem.error}</FormError>
        <FormActions pending={pending} onCancel={onDone}>
          Guardar presupuesto
        </FormActions>
      </form>
      {budget ? (
        <DeleteButton
          action={removeBudget}
          id={budget.categoryId}
          label="Quitar presupuesto"
          question="Se quita el límite. Tus movimientos no cambian."
          onDone={() => {
            toast("Presupuesto quitado");
            onDone();
          }}
        />
      ) : null}
    </div>
  );
}

export function NewBudgetButton({ options, currency }: { options: BudgetOption[]; currency: Currency }) {
  const [open, setOpen] = useState(false);
  if (!options.length) return null;
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        Nuevo presupuesto
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Crear presupuesto" subtitle="Define un límite por categoría para controlar tus gastos.">
        <BudgetForm options={options} currency={currency} onDone={() => setOpen(false)} />
      </Dialog>
    </>
  );
}

export function BudgetTile({ budget, currency }: { budget: Budget; currency: Currency }) {
  const [open, setOpen] = useState(false);
  return (
    <Card className="grid content-between gap-4 transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <BudgetMeter budget={budget} currency={currency} />
      <Button variant="ghost" size="sm" className="justify-self-end" onClick={() => setOpen(true)}>
        Editar<span className="sr-only"> presupuesto de {budget.name}</span>
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Presupuesto de ${budget.name}`}>
        <BudgetForm budget={budget} options={[]} currency={currency} onDone={() => setOpen(false)} />
      </Dialog>
    </Card>
  );
}
