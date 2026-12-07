import { badRequest, jsonResponse, serverError, unauthorized } from "@/lib/api";
import { query } from "@/lib/db";
import { getSessionUserId } from "@/lib/session";

/**
 * GET /api/categories?type=expense
 * - Soporta filtro opcional por tipo para que el frontend pueda poblar selects separados
 *   (ej: ingresos vs gastos).
 */
export async function GET(request) {
  try {
    const userId = await getSessionUserId(request);
    if (!userId) return unauthorized();

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const params = [userId];
    const conditions = ["user_id = $1"];
    if (type) {
      params.push(type);
      conditions.push(`type = $${params.length}`);
    }

    const { rows } = await query(
      `SELECT id, user_id AS "userId", name, type, color, created_at AS "createdAt"
         FROM categories
        WHERE ${conditions.join(" AND ")}
        ORDER BY name ASC`,
      params
    );

    return jsonResponse({ data: rows });
  } catch (error) {
    return serverError(error);
  }
}

/**
 * POST /api/categories
 * - Sirve para construir el catálogo personalizado del usuario; de momento no validamos
 *   duplicados por nombre, pero podría añadirse en la BD con un índice único.
 */
export async function POST(request) {
  try {
    const userId = await getSessionUserId(request);
    if (!userId) return unauthorized();

    const body = await request.json();
    const { name, type, color } = body;
    if (!name || !type) {
      return badRequest("name y type son obligatorios");
    }

    const { rows } = await query(
      `INSERT INTO categories (user_id, name, type, color)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id AS "userId", name, type, color, created_at AS "createdAt"`,
      [userId, name, type, color]
    );

    return jsonResponse({ data: rows[0] }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
