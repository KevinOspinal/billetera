"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { checkCredentials, createSession, destroySession, getUser, hashPassword, type User } from "@/lib/auth";
import { UNIQUE_VIOLATION, isDbError, transaction } from "@/lib/db";
import type { ActionResult } from "@/lib/domain";
import * as ledger from "@/lib/ledger";
import * as schemas from "@/lib/validation";

function parse<T extends z.ZodType>(schema: T, form: FormData): { data: z.output<T> } | { error: string } {
  const result = schema.safeParse(Object.fromEntries(form));
  return result.success ? { data: result.data } : { error: result.error.issues[0]?.message ?? "Revisa los datos." };
}

// Comprueba la sesión, valida los datos y convierte los fallos esperados en mensajes claros.
async function run<T extends z.ZodType>(
  schema: T,
  form: FormData,
  work: (user: User, data: z.output<T>) => Promise<unknown>,
  duplicated = "Ya existe uno con ese nombre."
): Promise<ActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Tu sesión terminó. Vuelve a iniciar sesión." };
  const parsed = parse(schema, form);
  if ("error" in parsed) return { ok: false, error: parsed.error };

  try {
    await work(user, parsed.data);
  } catch (error) {
    if (error instanceof ledger.OverdraftWarning) return { ok: false, warning: error.message };
    if (error instanceof ledger.LedgerError) return { ok: false, error: error.message };
    if (isDbError(error, UNIQUE_VIOLATION)) return { ok: false, error: duplicated };
    console.error(error);
    return { ok: false, error: "No se pudo guardar. Inténtalo de nuevo." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveMovement(form: FormData) {
  return run(schemas.movementSchema, form, (user, { id, confirmed, ...input }) =>
    ledger.saveMovement(user.id, input, { id: id ?? undefined, confirmed: confirmed === "1" })
  );
}

export async function deleteMovement(form: FormData) {
  return run(schemas.idSchema, form, (user, { id }) => ledger.deleteMovement(user.id, id));
}

export async function createAccount(form: FormData) {
  return run(schemas.newAccountSchema, form, (user, input) => ledger.createAccount(user.id, input), "Ya tienes una cuenta con ese nombre.");
}

export async function updateAccount(form: FormData) {
  return run(schemas.accountSchema, form, (user, { id, ...input }) => ledger.updateAccount(user.id, id, input), "Ya tienes una cuenta con ese nombre.");
}

export async function removeAccount(form: FormData) {
  return run(schemas.idSchema, form, (user, { id }) => ledger.removeAccount(user.id, id));
}

export async function restoreAccount(form: FormData) {
  return run(schemas.idSchema, form, (user, { id }) => ledger.restoreAccount(user.id, id), "Ya tienes una cuenta activa con ese nombre.");
}

export async function makePrimary(form: FormData) {
  return run(schemas.idSchema, form, (user, { id }) => ledger.makePrimary(user.id, id));
}

export async function saveRate(form: FormData) {
  return run(schemas.rateSchema, form, (user, { currency, rate }) => transaction((client) => ledger.saveRate(client, user.id, currency, rate)));
}

export async function saveCategory(form: FormData) {
  return run(schemas.categorySchema, form, (user, { id, ...input }) => ledger.saveCategory(user.id, input, id ?? undefined), "Ya tienes una categoría con ese nombre.");
}

export async function removeCategory(form: FormData) {
  return run(schemas.idSchema, form, (user, { id }) => ledger.removeCategory(user.id, id));
}

export async function saveBudget(form: FormData) {
  return run(schemas.budgetSchema, form, (user, { categoryId, amount }) => ledger.saveBudget(user.id, categoryId, amount));
}

export async function removeBudget(form: FormData) {
  return run(schemas.idSchema, form, (user, { id }) => ledger.removeBudget(user.id, id));
}

export async function login(form: FormData): Promise<ActionResult> {
  const parsed = parse(schemas.loginSchema, form);
  if ("error" in parsed) return { ok: false, error: parsed.error };
  const result = await checkCredentials(parsed.data.email, parsed.data.password);
  if ("error" in result) return { ok: false, error: result.error };
  await createSession(result.userId);
  return { ok: true, redirectTo: schemas.safePath(form.get("volver")) };
}

export async function register(form: FormData): Promise<ActionResult> {
  const parsed = parse(schemas.registerSchema, form);
  if ("error" in parsed) return { ok: false, error: parsed.error };
  const { password, ...data } = parsed.data;
  try {
    const userId = await ledger.createUser({ ...data, passwordHash: await hashPassword(password) });
    await createSession(userId);
  } catch (error) {
    if (isDbError(error, UNIQUE_VIOLATION)) return { ok: false, error: "Ya hay una cuenta con ese correo. Inicia sesión." };
    throw error;
  }
  return { ok: true, redirectTo: "/dashboard" };
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
