import { query } from "@/lib/db";

// Comprueban que el recurso referenciado pertenece al usuario de la sesión.
export async function ownsAccount(userId, accountId) {
  const { rows } = await query("SELECT 1 FROM accounts WHERE id = $1 AND user_id = $2", [accountId, userId]);
  return rows.length > 0;
}

export async function ownsCategory(userId, categoryId) {
  const { rows } = await query("SELECT 1 FROM categories WHERE id = $1 AND user_id = $2", [categoryId, userId]);
  return rows.length > 0;
}
