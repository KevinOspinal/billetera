import { query } from "@/lib/db";
import { badRequest, jsonResponse, serverError, unauthorized } from "@/lib/api";
import { getSessionUserId } from "@/lib/session";

/**
 * GET /api/accounts
 * - El usuario sale siempre de la sesión, nunca de la query.
 * - Siempre devolvemos camelCase para que coincida con los componentes del frontend.
 */
export async function GET(request) {
  try {
    const userId = await getSessionUserId(request);
    if (!userId) return unauthorized();

    const { rows } = await query(
      `SELECT id, user_id AS "userId", name, type, currency, initial_balance AS "initialBalance",
              current_balance AS "currentBalance", status, created_at AS "createdAt"
         FROM accounts
        WHERE user_id = $1
        ORDER BY created_at DESC`,
      [userId]
    );

    return jsonResponse({ data: rows });
  } catch (error) {
    return serverError(error);
  }
}

/**
 * POST /api/accounts
 * - Espera `name` y opcionalmente tipo, moneda y saldo inicial.
 * - iniciamos `current_balance` con el mismo valor de `initial_balance` para evitar discrepancias.
 */
export async function POST(request) {
  try {
    const userId = await getSessionUserId(request);
    if (!userId) return unauthorized();

    const body = await request.json();
    const { name, type = "bank", currency = "COP", initialBalance = 0 } = body;

    if (!name) {
      return badRequest("name es obligatorio");
    }

    const { rows } = await query(
      `INSERT INTO accounts (user_id, name, type, currency, initial_balance, current_balance)
       VALUES ($1, $2, $3, $4, $5, $5)
       RETURNING id, user_id AS "userId", name, type, currency, initial_balance AS "initialBalance",
                 current_balance AS "currentBalance", status, created_at AS "createdAt"`,
      [userId, name, type, currency, Number(initialBalance)]
    );

    return jsonResponse({ data: rows[0] }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
