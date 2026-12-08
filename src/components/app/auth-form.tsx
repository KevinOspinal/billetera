"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { login, register } from "@/actions";
import { Field, Select, fieldClass } from "@/components/ui/controls";
import { FormError, useAction } from "@/components/ui/form";
import { CURRENCIES, CURRENCY_NAMES } from "@/lib/money";

export function AuthForm({ mode, returnTo }: { mode: "login" | "register"; returnTo?: string }) {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const isNew = mode === "register";
  const { pending, problem, submit } = useAction(isNew ? register : login, (result) => router.replace(result.redirectTo ?? "/dashboard"));

  return (
    <form method="post" onSubmit={submit} className="space-y-5">
      {returnTo ? <input type="hidden" name="volver" value={returnTo} /> : null}
      {isNew ? (
        <Field label="¿Cómo te llamas?">
          <input name="name" required maxLength={60} autoComplete="name" className={fieldClass} />
        </Field>
      ) : null}
      <Field label="Correo">
        <input type="email" name="email" required autoComplete="email" className={fieldClass} />
      </Field>
      <div>
        <Field label="Contraseña" hint={isNew ? "Mínimo 10 caracteres. Una frase corta funciona bien." : undefined}>
          <input type={visible ? "text" : "password"} name="password" required minLength={isNew ? 10 : undefined} autoComplete={isNew ? "new-password" : "current-password"} className={fieldClass} />
        </Field>
        <button type="button" aria-pressed={visible} onClick={() => setVisible(!visible)} className="min-h-11 text-sm text-suave underline-offset-4 hover:text-texto hover:underline">
          {visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        </button>
      </div>
      {isNew ? (
        <Field label="Moneda principal" hint="En ella verás tus totales. Podrás tener cuentas en otras monedas.">
          <Select name="currency" defaultValue="COP">
            {CURRENCIES.map((currency) => (
              <option key={currency} value={currency}>
                {CURRENCY_NAMES[currency]}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      <FormError>{problem.error}</FormError>
      <button
        disabled={pending}
        className="min-h-12 w-full rounded-2xl bg-linear-to-r from-sky-500 via-sky-400 to-cyan-300 font-extrabold text-slate-950 shadow-lg shadow-sky-500/30 transition duration-200 hover:-translate-y-0.5 hover:brightness-110 active:scale-[.98] disabled:opacity-70"
      >
        {pending ? "Un momento…" : isNew ? "Crear mi cuenta" : "Entrar en Lúmina"}
      </button>
    </form>
  );
}
