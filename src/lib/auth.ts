import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { query } from "./db";
import type { Currency } from "./money";
import { SESSION_COOKIE } from "./session-cookie";

const SESSION_DAYS = 30;
const MAX_ATTEMPTS = 10;
const ATTEMPT_WINDOW = "15 minutes";
// Se compara contra este hash cuando el correo no existe, para que ambas respuestas tarden igual.
const DUMMY_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO7ZBnJ0xHcCqZ9Hk0VnV5w8c9m1Jm0iK";

export type User = { id: number; name: string; email: string; currency: Currency };

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export const hashPassword = (password: string) => bcrypt.hash(password, 12);

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  await query("DELETE FROM sessions WHERE expires_at < now()");
  await query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))", [
    hashToken(token),
    userId,
    SESSION_DAYS,
  ]);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
  store.delete(SESSION_COOKIE);
}

export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [user] = await query<User>(
    `SELECT u.id, u.name, u.email, u.currency
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [hashToken(token)]
  );
  return user ?? null;
});

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

export async function checkCredentials(email: string, password: string): Promise<{ userId: number } | { error: string }> {
  // El intento se registra antes de contar, así varias peticiones a la vez no se saltan el límite.
  await query("INSERT INTO login_attempts (email) VALUES ($1)", [email]);
  const [recent] = await query<{ total: number }>(
    `SELECT count(*)::int AS total FROM login_attempts WHERE email = $1 AND attempted_at > now() - interval '${ATTEMPT_WINDOW}'`,
    [email]
  );
  if ((recent?.total ?? 0) > MAX_ATTEMPTS) {
    return { error: "Demasiados intentos con este correo. Espera 15 minutos y vuelve a probar." };
  }

  const [user] = await query<{ id: number; password_hash: string }>("SELECT id, password_hash FROM users WHERE email = $1", [email]);
  const matches = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !matches) return { error: "El correo o la contraseña no coinciden." };

  await query("DELETE FROM login_attempts WHERE email = $1 OR attempted_at < now() - interval '1 day'", [email]);
  return { userId: user.id };
}
