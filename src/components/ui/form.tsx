"use client";

import { CircleAlert } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState, useTransition, type CSSProperties, type FormEvent, type ReactNode } from "react";
import type { ActionResult } from "@/lib/domain";
import { Button } from "./controls";
import { Sunny } from "./sunny";

type Action = (form: FormData) => Promise<ActionResult>;

// Envía el formulario a una acción del servidor sin borrar lo escrito si algo falla.
export function useAction(action: Action, onSuccess: (result: ActionResult & { ok: true }) => void) {
  const [pending, startTransition] = useTransition();
  const [problem, setProblem] = useState<{ error?: string; warning?: string }>({});

  const run = (form: FormData) =>
    startTransition(async () => {
      let result: ActionResult;
      try {
        result = await action(form);
      } catch {
        result = { ok: false, error: "No hay conexión con Lúmina. Inténtalo de nuevo." };
      }
      if (result.ok) onSuccess(result);
      setProblem(result.ok ? {} : result);
    });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    run(new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter));
  };

  return { pending, problem, run, submit, clear: () => setProblem({}) };
}

export function FormError({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-start gap-2 text-sm font-medium text-rose-600 dark:text-rose-400">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {children}
    </p>
  );
}

// Borrar pide una confirmación en el mismo sitio, explicando qué va a pasar.
export function DeleteButton({ action, id, label, question, onDone }: { action: Action; id: number; label: string; question: string; onDone: () => void }) {
  const [asking, setAsking] = useState(false);
  const { pending, problem, run } = useAction(action, onDone);

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="min-h-11 text-sm font-semibold text-rose-600 underline-offset-4 hover:underline dark:text-rose-400">
        {label}
      </button>
    );
  }
  return (
    <div role="group" aria-label={label} className="space-y-3 rounded-2xl bg-hundido p-4 text-sm">
      <p className="font-medium">{question}</p>
      <FormError>{problem.error}</FormError>
      <div className="flex flex-wrap gap-2">
        <Button
          autoFocus
          variant="danger"
          disabled={pending}
          onClick={() => {
            const form = new FormData();
            form.set("id", String(id));
            run(form);
          }}
        >
          {pending ? "Un momento…" : label}
        </Button>
        <Button variant="ghost" onClick={() => setAsking(false)}>
          No, volver
        </Button>
      </div>
    </div>
  );
}

type ShowToast = (message: string, celebrate?: boolean) => void;
const ToastContext = createContext<ShowToast>(() => {});
export const useToast = () => useContext(ToastContext);

const CONFETTI = ["bg-sky-400", "bg-rose-400", "bg-amber-400", "bg-emerald-400", "bg-violet-400", "bg-pink-400"];

function Confetti() {
  return (
    <span aria-hidden="true" className="absolute inset-x-0 top-0 mx-auto size-0">
      {Array.from({ length: 24 }, (_, index) => {
        const angle = Math.PI * (1.08 + (index / 23) * 0.84);
        const reach = 90 + (index % 4) * 45;
        const style = { "--x": `${Math.round(Math.cos(angle) * reach)}px`, "--y": `${Math.round(Math.sin(angle) * reach)}px` } as CSSProperties;
        return <span key={index} style={style} className={`absolute animate-confeti ${index % 2 ? "size-2 rounded-full" : "h-3 w-1.5 rounded-xs"} ${CONFETTI[index % CONFETTI.length]}`} />;
      })}
    </span>
  );
}

// `celebrate` lanza confeti: para lo que se crea, no para lo que se borra.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string; celebrate: boolean } | null>(null);
  const show = useCallback<ShowToast>((message, celebrate = false) => setToast((previous) => ({ id: (previous?.id ?? 0) + 1, message, celebrate })), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex justify-center px-4 lg:bottom-8">
        {toast ? (
          <p key={toast.id} className="relative flex animate-aparecer items-center gap-2 rounded-full bg-papel py-2 pr-5 pl-2 text-sm font-bold shadow-2xl ring-1 ring-linea">
            {toast.celebrate ? <Confetti /> : null}
            <Sunny className="size-9" />
            {toast.message}
          </p>
        ) : null}
      </div>
    </ToastContext>
  );
}

// Cierre de cada formulario en ventana: cancelar y guardar, a la derecha.
export function FormActions({ pending, onCancel, children, disabled }: { pending: boolean; onCancel?: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      {onCancel ? (
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
      ) : null}
      <Button type="submit" disabled={pending || disabled}>
        {pending ? "Guardando…" : children}
      </Button>
    </div>
  );
}
