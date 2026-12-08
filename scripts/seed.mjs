// Crea una cuenta de demostración con cuatro meses de movimientos.
// Solo funciona contra una base de datos local. Cada ejecución reinicia la cuenta demo.
import { readFile } from "node:fs/promises";
import bcrypt from "bcryptjs";
import pg from "pg";

const DEMO = { name: "Ana Ruiz", email: "demo@lumina.test", password: "zocalos-de-colores" };

const url = new URL(process.env.DATABASE_URL ?? "postgresql://falta");
if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
  throw new Error("Los datos de demostración solo se cargan en una base de datos local.");
}

const today = new Intl.DateTimeFormat("en-CA", { timeZone: process.env.APP_TIME_ZONE ?? "America/Bogota" }).format(new Date());
const categories = JSON.parse(await readFile(new URL("../src/lib/default-categories.json", import.meta.url), "utf8"));

// Aleatorio con semilla: los mismos datos en cada ejecución.
let state = 7;
const random = () => ((state = (state * 16807) % 2147483647) - 1) / 2147483646;
const between = (min, max, step) => Math.round((min + random() * (max - min)) / step) * step;

const client = new pg.Client({ connectionString: url.href });
await client.connect();
await client.query("BEGIN");
await client.query("DELETE FROM users WHERE email = $1", [DEMO.email]);
const one = async (sql, values) => (await client.query(`${sql} RETURNING id`, values)).rows[0].id;

const user = await one("INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)", [DEMO.name, DEMO.email, await bcrypt.hash(DEMO.password, 12)]);
const category = {};
for (const c of categories) {
  category[c.name] = await one("INSERT INTO categories (user_id, kind, name, icon, tint) VALUES ($1, $2, $3, $4, $5)", [user, c.kind, c.name, c.icon, c.tint]);
}
await client.query("INSERT INTO exchange_rates (user_id, currency, rate) VALUES ($1, 'USD', 4000)", [user]);
const account = (name, kind, currency, opening, primary = false) =>
  one("INSERT INTO accounts (user_id, name, kind, currency, opening_balance, is_primary) VALUES ($1, $2, $3, $4, $5, $6)", [user, name, kind, currency, opening, primary]);
const bank = await account("Cuenta nómina", "bank", "COP", 3200000, true);
const cash = await account("Billetera", "cash", "COP", 180000);
const visa = await account("Tarjeta Visa", "credit", "COP", -640000);
const usd = await account("Ahorro viaje", "savings", "USD", 850);

async function add(kind, day, accountId, amount, { cat = null, to = null, toAmount = null, text = "", rate = 1 } = {}) {
  if (day > today) return;
  await client.query(
    `INSERT INTO transactions (user_id, kind, account_id, amount, rate, category_id, to_account_id, to_amount, description, occurred_on)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [user, kind, accountId, amount, rate, cat && category[cat], to, to && (toAmount ?? amount), text, day]
  );
}

const start = new Date(`${today.slice(0, 7)}-01T00:00:00Z`);
start.setUTCMonth(start.getUTCMonth() - 3);
for (let i = 0; i < 4; i += 1) {
  const month = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1)).toISOString().slice(0, 7);
  const last = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i + 1, 0)).getUTCDate();
  const on = (day) => `${month}-${String(day).padStart(2, "0")}`;

  await add("income", on(1), bank, 5400000, { cat: "Salario", text: "Nómina" });
  await add("expense", on(2), bank, 1350000, { cat: "Casa", text: "Arriendo" });
  await add("transfer", on(3), bank, 150000, { to: cash, text: "Retiro en cajero" });
  await add("expense", on(5), bank, between(180000, 240000, 1000), { cat: "Servicios", text: "Luz, agua e internet" });
  await add("transfer", on(6), bank, 600000, { to: visa, text: "Pago de la tarjeta" });
  await add("transfer", on(15), bank, 400000, { to: usd, toAmount: 100, text: "Ahorro del mes" });
  if (i % 2 === 0) await add("income", on(18), bank, between(500000, 900000, 50000), { cat: "Independiente", text: "Proyecto de diseño" });

  for (let day = 1; day <= last; day += 1) {
    if (random() < 0.45) await add("expense", on(day), cash, between(6000, 16000, 500), { cat: "Transporte", text: random() < 0.5 ? "Bus" : "Metro" });
    if (random() < 0.28) await add("expense", on(day), visa, between(22000, 78000, 1000), { cat: "Restaurantes", text: random() < 0.5 ? "Almuerzo" : "Domicilio" });
    if (day % 6 === 4) await add("expense", on(day), bank, between(90000, 190000, 1000), { cat: "Mercado", text: "Mercado de la semana" });
    if (random() < 0.07) await add("expense", on(day), visa, between(40000, 150000, 5000), { cat: "Diversión", text: "Cine y salidas" });
    if (random() < 0.03) await add("expense", on(day), bank, between(60000, 180000, 5000), { cat: "Salud", text: "Droguería" });
  }
}

for (const [name, amount] of [["Mercado", 600000], ["Restaurantes", 250000], ["Transporte", 160000], ["Diversión", 200000], ["Servicios", 180000]]) {
  await client.query("INSERT INTO budgets (category_id, user_id, amount) VALUES ($1, $2, $3)", [category[name], user, amount]);
}
await client.query("COMMIT");
await client.end();
console.log(`Cuenta de demostración lista: ${DEMO.email} (la contraseña está en scripts/seed.mjs)`);
