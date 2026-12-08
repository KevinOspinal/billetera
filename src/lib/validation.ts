import { z } from "zod";
import { isDate } from "./dates";
import { ACCOUNT_KINDS } from "./domain";
import { CURRENCIES } from "./money";

const AMOUNT = /^\d{1,12}(\.\d{1,2})?$/;

const id = z.coerce.number().int().positive();
const positiveAmount = z.string().regex(AMOUNT, "Escribe un monto.").refine((value) => Number(value) > 0, "El monto debe ser mayor que cero.");
const anyAmount = z.string().regex(AMOUNT, "Escribe un monto válido.");
const tint = z.coerce.number().int().min(0).max(9);
// Los campos vacíos de un formulario llegan como "".
const optional = <T extends z.ZodType>(schema: T) => z.preprocess((value) => (value === "" || value === undefined ? null : value), schema.nullable());

export const movementSchema = z.object({
  id: optional(id),
  kind: z.enum(["income", "expense", "transfer"]),
  accountId: z.coerce.number("Elige una cuenta.").int().positive("Elige una cuenta."),
  amount: positiveAmount,
  categoryId: optional(id),
  toAccountId: optional(id),
  toAmount: optional(positiveAmount),
  description: z.string().trim().max(120, "El detalle admite hasta 120 caracteres."),
  occurredOn: z.string().refine(isDate, "Elige una fecha válida."),
  confirmed: z.literal("1").optional(),
});

export const newAccountSchema = z.object({
  name: z.string().trim().min(1, "Ponle un nombre a la cuenta.").max(40, "El nombre admite hasta 40 caracteres."),
  kind: z.enum(ACCOUNT_KINDS),
  currency: z.enum(CURRENCIES),
  balance: z.preprocess((value) => value || "0", anyAmount),
  rate: optional(positiveAmount),
});

export const accountSchema = newAccountSchema.pick({ name: true }).extend({ id, realBalance: optional(anyAmount) });

export const rateSchema = z.object({ currency: z.enum(CURRENCIES), rate: positiveAmount });

export const categorySchema = z.object({
  id: optional(id),
  name: z.string().trim().min(1, "Ponle un nombre a la categoría.").max(30, "El nombre admite hasta 30 caracteres."),
  kind: z.enum(["income", "expense"]),
  icon: z.string().regex(/^[a-z]{2,20}$/, "Elige un icono."),
  tint,
});

export const budgetSchema = z.object({ categoryId: z.coerce.number("Elige una categoría.").int().positive("Elige una categoría."), amount: positiveAmount });

export const idSchema = z.object({ id });

const email = z.string().trim().toLowerCase().pipe(z.email("Escribe un correo válido."));

export const loginSchema = z.object({ email, password: z.string().min(1, "Escribe tu contraseña.").max(200) });

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Escribe tu nombre.").max(60, "El nombre admite hasta 60 caracteres."),
  email,
  password: z
    .string()
    .min(10, "La contraseña necesita al menos 10 caracteres.")
    // bcrypt ignora todo lo que pase de 72 bytes.
    .refine((value) => new TextEncoder().encode(value).length <= 72, "La contraseña es demasiado larga."),
  currency: z.enum(CURRENCIES),
});

// Solo acepta rutas internas, para que el enlace de login no pueda enviar a otro sitio.
export function safePath(value: unknown) {
  if (typeof value !== "string" || !/^\/(?![/\\])[^\\\s]*$/.test(value)) return "/dashboard";
  return value;
}
