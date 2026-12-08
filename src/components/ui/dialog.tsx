"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

type Props = { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode };

// Usa <dialog>: Escape, foco atrapado y fondo bloqueado vienen del navegador.
// En celular sube desde abajo; en pantallas grandes aparece al centro.
export function Dialog({ open, onClose, title, subtitle, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (open && dialog && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      className="mx-auto mt-auto mb-0 max-h-[94dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-card border border-linea bg-papel text-texto shadow-2xl transition duration-300 ease-salto backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm sm:my-auto sm:rounded-card starting:open:translate-y-10 starting:open:scale-95 starting:open:opacity-0"
    >
      {open ? (
        <div className="p-5 sm:p-7">
          <header className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h2 id={titleId} className="text-xl font-extrabold">
                {title}
              </h2>
              {subtitle ? <p className="text-sm text-suave">{subtitle}</p> : null}
            </div>
            <button type="button" onClick={onClose} aria-label="Cerrar" className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-suave transition hover:rotate-90 hover:bg-hundido hover:text-texto">
              <X aria-hidden="true" className="size-5" />
            </button>
          </header>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}
