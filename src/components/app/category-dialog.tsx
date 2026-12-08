"use client";

import { useState } from "react";
import { removeCategory, saveCategory } from "@/actions";
import { CATEGORY_ICONS, CategoryIcon } from "@/components/ui/category-icon";
import { Button, Field, fieldClass } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/dialog";
import { DeleteButton, FormActions, FormError, useAction, useToast } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import type { Category } from "@/lib/domain";
import { OTHER_TINT, TINTS } from "@/lib/paint";

type Kind = Category["kind"];
type Draft = { icon: string; tint: number };

function CategoryForm({ category, kind, draft, setDraft, onDone }: { category?: Category; kind: Kind; draft: Draft; setDraft: (draft: Draft) => void; onDone: () => void }) {
  const toast = useToast();
  const { pending, problem, submit } = useAction(saveCategory, () => {
    toast("Categoría guardada", !category);
    onDone();
  });

  return (
    <div className="grid gap-5">
      <form onSubmit={submit} className="grid gap-5">
        <input type="hidden" name="kind" value={kind} />
        {category ? <input type="hidden" name="id" value={category.id} /> : null}
        <div className="flex items-end gap-3">
          <CategoryIcon {...draft} className="size-12" />
          <Field label="Nombre" className="flex-1">
            <input name="name" required maxLength={30} data-autofocus defaultValue={category?.name} placeholder={kind === "expense" ? "Mascotas" : "Ventas"} className={fieldClass} />
          </Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Color</legend>
          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
            {TINTS.map((option, tint) => (
              <label key={option.name} title={option.name} className="grid min-h-11 place-items-center rounded-xl border border-transparent hover:bg-hundido has-checked:border-sky-500 has-checked:bg-sky-500/10 has-focus-visible:outline-2 has-focus-visible:outline-sky-500">
                <input type="radio" name="tint" value={tint} checked={tint === draft.tint} onChange={() => setDraft({ ...draft, tint })} className="sr-only" />
                <span className={cn("size-6 rounded-full", option.dot)} />
                <span className="sr-only">{option.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Icono</legend>
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
            {Object.entries(CATEGORY_ICONS).map(([key, { icon: Icon, label }]) => (
              <label key={key} title={label} className="grid min-h-11 place-items-center rounded-xl border border-transparent text-suave hover:bg-hundido has-checked:border-sky-500 has-checked:bg-sky-500/10 has-checked:text-texto has-focus-visible:outline-2 has-focus-visible:outline-sky-500">
                <input type="radio" name="icon" value={key} checked={key === draft.icon} onChange={() => setDraft({ ...draft, icon: key })} className="sr-only" />
                <Icon aria-hidden="true" className="size-5" />
                <span className="sr-only">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <FormError>{problem.error}</FormError>
        <FormActions pending={pending} onCancel={onDone}>
          {category ? "Guardar cambios" : "Crear categoría"}
        </FormActions>
      </form>
      {category ? (
        <DeleteButton
          action={removeCategory}
          id={category.id}
          label="Quitar categoría"
          question={category.uses ? "Ya no podrás elegirla y se borra su presupuesto. Los movimientos que la usan se conservan." : "No tiene movimientos, así que se borrará del todo."}
          onDone={() => {
            toast("Categoría quitada");
            onDone();
          }}
        />
      ) : null}
    </div>
  );
}

export function CategoryButton({ category, kind }: { category?: Category; kind: Kind }) {
  const initial = { icon: category?.icon ?? "sparkles", tint: category?.tint ?? (kind === "expense" ? OTHER_TINT : 3) };
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(initial);
  const start = () => {
    setDraft(initial);
    setOpen(true);
  };

  return (
    <>
      {category ? (
        <button type="button" onClick={start} className="flex w-full items-center gap-3 rounded-2xl border border-linea p-3 text-left text-sm transition duration-200 hover:-translate-y-0.5 hover:bg-hundido hover:shadow-md">
          <CategoryIcon {...category} />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{category.name}</span>
            <span className="block text-suave">{category.uses === 1 ? "1 movimiento" : `${category.uses} movimientos`}</span>
          </span>
        </button>
      ) : (
        <Button onClick={start}>Nueva categoría</Button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title={category ? "Editar categoría" : kind === "expense" ? "Nueva categoría de gasto" : "Nueva categoría de ingreso"}>
        <CategoryForm {...{ category, kind, draft, setDraft }} onDone={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
