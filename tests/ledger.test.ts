import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { shiftDay, shiftMonth, today } from "@/lib/dates";
import { closePool, query } from "@/lib/db";
import * as ledger from "@/lib/ledger";
import { sumDays } from "@/lib/periods";
import * as data from "@/lib/queries";

let user: number;
let other: number;
let bank: number;
let food: number;
let salary: number;
let count = 0;
const day = today();
const month = day.slice(0, 7);

const newUser = () => ledger.createUser({ name: "Ana", email: `u${(count += 1)}@example.com`, passwordHash: "x", currency: "COP" });
const newAccount = (userId: number, name: string, extra: Partial<ledger.AccountInput> = {}) =>
  ledger.createAccount(userId, { name, kind: "bank", currency: "COP", balance: "0", rate: null, ...extra });
const categoryOf = async (userId: number, name: string) => (await data.getCategories(userId)).find((c) => c.name === name)!.id;
const balance = async (id: number) => (await data.getAccounts(user)).find((a) => a.id === id)!.balance;
const save = (input: Partial<ledger.MovementInput>, options?: Parameters<typeof ledger.saveMovement>[2], userId = user) =>
  ledger.saveMovement(
    userId,
    { kind: "expense", accountId: bank, amount: "1000", categoryId: input.kind === "transfer" ? null : food, toAccountId: null, toAmount: null, description: "", occurredOn: day, ...input },
    options
  );
const period = { from: `${month}-01`, to: day };
const monthTotals = async () => sumDays(await data.getDailyTotals(user, period));

beforeEach(async () => {
  user = await newUser();
  other = await newUser();
  bank = await newAccount(user, "Banco", { balance: "3000000" });
  food = await categoryOf(user, "Mercado");
  salary = await categoryOf(user, "Salario");
});
afterAll(closePool);

describe("saldos", () => {
  it("suma ingresos, resta gastos y se corrige al editar o borrar", async () => {
    await save({ kind: "income", categoryId: salary, amount: "500000" });
    const id = await save({ amount: "20000.50" });
    expect(await balance(bank)).toBe(3479999.5);
    await save({ amount: "100000" }, { id });
    expect(await balance(bank)).toBe(3400000);
    await ledger.deleteMovement(user, id);
    expect(await balance(bank)).toBe(3500000);
  });

  it("editar una cuenta sin escribir un saldo no lo cambia", async () => {
    await save({ amount: "50000" });
    await ledger.updateAccount(user, bank, { name: "Otro nombre", realBalance: null });
    expect(await balance(bank)).toBe(2950000);
    await ledger.updateAccount(user, bank, { name: "Otro nombre", realBalance: "1000000" });
    expect(await balance(bank)).toBe(1000000);
    expect((await monthTotals()).expense).toBe(50000);
  });

  it("avisa antes de dejar una cuenta en negativo y guarda si se confirma", async () => {
    await expect(save({ amount: "3000001" })).rejects.toBeInstanceOf(ledger.OverdraftWarning);
    expect(await balance(bank)).toBe(3000000);
    await save({ amount: "3000001" }, { confirmed: true });
    expect(await balance(bank)).toBe(-1);
  });
});

describe("tarjetas y transferencias", () => {
  it("comprar sube la deuda, pagar la baja y el gasto se cuenta una sola vez", async () => {
    const visa = await newAccount(user, "Visa", { kind: "credit", balance: "500000" });
    expect(await balance(visa)).toBe(-500000);
    await save({ accountId: visa, amount: "100000" });
    expect(await balance(visa)).toBe(-600000);
    await save({ kind: "transfer", toAccountId: visa, amount: "100000" });
    expect(await balance(visa)).toBe(-500000);
    expect(await balance(bank)).toBe(2900000);
    expect(await monthTotals()).toMatchObject({ income: 0, expense: 100000 });
    expect(data.summarize(await data.getAccounts(user))).toEqual({ available: 2900000, debt: 500000, netWorth: 2400000 });
  });

  it("convierte monedas con el monto recibido y la tasa guardada", async () => {
    await expect(newAccount(user, "USD", { currency: "USD" })).rejects.toBeInstanceOf(ledger.LedgerError);
    const usd = await newAccount(user, "USD", { currency: "USD", balance: "10", rate: "4000" });
    await expect(save({ kind: "transfer", toAccountId: usd, amount: "400000" })).rejects.toThrow("USD");
    await save({ kind: "transfer", toAccountId: usd, amount: "400000", toAmount: "100" });
    expect(await balance(usd)).toBe(110);
    const id = await save({ accountId: usd, amount: "10" });
    expect((await monthTotals()).expense).toBe(40000);
    await newAccount(user, "USD 2", { currency: "USD", rate: "5000" });
    await save({ accountId: usd, amount: "20" }, { id });
    expect((await monthTotals()).expense).toBe(80000);
  });

  it("rechaza transferir a la misma cuenta y fechas futuras", async () => {
    await expect(save({ kind: "transfer", toAccountId: bank })).rejects.toBeInstanceOf(ledger.LedgerError);
    await expect(save({ occurredOn: shiftDay(day, 1) })).rejects.toBeInstanceOf(ledger.LedgerError);
  });
});

describe("cada persona solo toca lo suyo", () => {
  it("no permite usar, editar ni borrar datos ajenos", async () => {
    const id = await save({ amount: "1000" });
    const theirs = await newAccount(other, "Suya", { balance: "9000" });
    await expect(save({ accountId: theirs })).rejects.toBeInstanceOf(ledger.LedgerError);
    await expect(save({ kind: "transfer", toAccountId: theirs })).rejects.toBeInstanceOf(ledger.LedgerError);
    await expect(save({ categoryId: await categoryOf(other, "Mercado") })).rejects.toBeInstanceOf(ledger.LedgerError);
    await expect(save({ accountId: theirs, categoryId: await categoryOf(other, "Mercado") }, { id }, other)).rejects.toBeInstanceOf(ledger.LedgerError);
    await ledger.deleteMovement(other, id);
    await ledger.removeAccount(other, bank);
    await ledger.removeCategory(other, food);
    await expect(ledger.updateAccount(other, bank, { name: "x", realBalance: "0" })).rejects.toBeInstanceOf(ledger.LedgerError);
    await expect(ledger.saveBudget(other, food, "5")).rejects.toBeInstanceOf(ledger.LedgerError);
    expect(await balance(bank)).toBe(2999000);
    expect((await data.getMovements(other, {}, { size: 10 })).movements).toEqual([]);
  });

  it("no deja pisar el presupuesto de otra persona", async () => {
    await ledger.saveBudget(user, food, "100");
    await ledger.saveBudget(other, food, "5").catch(() => {});
    await ledger.removeBudget(other, food);
    expect((await data.getBudgets(user, month))[0]).toMatchObject({ limit: 100 });
  });

  it("la base de datos rechaza montos imposibles", async () => {
    await expect(save({ amount: "NaN" })).rejects.toThrow();
    await expect(save({ amount: "-5" })).rejects.toThrow();
  });
});

describe("historial, categorías y presupuestos", () => {
  it("archiva lo que tiene movimientos y borra lo que no", async () => {
    const id = await save({ amount: "1000" });
    await ledger.removeAccount(user, bank);
    expect(await data.getAccounts(user)).toEqual([]);
    expect(await data.getAccounts(user, { archived: true })).toHaveLength(1);
    await save({ amount: "2000" }, { id });
    await expect(save({ amount: "1000" })).rejects.toBeInstanceOf(ledger.LedgerError);
    await ledger.restoreAccount(user, bank);
    expect(await balance(bank)).toBe(2998000);

    const empty = await newAccount(user, "Vacía");
    await ledger.removeAccount(user, empty);
    expect(await query("SELECT 1 FROM accounts WHERE id = $1", [empty])).toEqual([]);
  });

  it("una categoría archivada vuelve al crearla otra vez", async () => {
    await save({});
    await ledger.removeCategory(user, food);
    expect((await data.getCategories(user)).some((c) => c.id === food)).toBe(false);
    await ledger.saveCategory(user, { name: "mercado", kind: "expense", icon: "basket", tint: 1 });
    expect((await data.getCategories(user)).find((c) => c.id === food)?.name).toBe("mercado");
    await expect(ledger.saveCategory(user, { name: "Mercado", kind: "expense", icon: "basket", tint: 1 })).rejects.toThrow();
  });

  it("el presupuesto cuenta solo el mes y muestra el exceso", async () => {
    await ledger.saveBudget(user, food, "300000");
    await save({ amount: "480000" });
    await save({ amount: "90000", occurredOn: `${shiftMonth(month, -1)}-15` });
    expect((await data.getBudgets(user, month))[0]).toMatchObject({ limit: 300000, spent: 480000 });
    expect(await data.getCategoryTotals(user, period)).toMatchObject([{ name: "Mercado", total: 480000 }]);
    expect(await data.getDailyTotals(user, period)).toEqual([{ date: day, income: 0, expense: 480000 }]);
    await expect(ledger.saveBudget(user, salary, "1")).rejects.toBeInstanceOf(ledger.LedgerError);
  });

  it("filtra movimientos sin confundir comodines de búsqueda", async () => {
    await save({ description: "Pan 100%" });
    await save({ description: "Leche", occurredOn: `${shiftMonth(month, -1)}-10` });
    const find = (filters: data.MovementFilters, size = 10, page = 1) => data.getMovements(user, filters, { size, page });
    expect(await find({ search: "%" })).toMatchObject({ count: 1, expense: 1000 });
    expect(await find(period)).toMatchObject({ count: 1, pages: 1 });
    expect(await find({ accountId: bank, categoryId: food, kind: "expense" })).toMatchObject({ count: 2 });
    expect(await find({}, 1, 1)).toMatchObject({ pages: 2, movements: [{ description: "Pan 100%" }] });
    expect(await find({}, 1, 99)).toMatchObject({ page: 2, movements: [{ description: "Leche" }] });
  });

  it("siempre hay una sola cuenta principal entre las activas", async () => {
    const cash = await newAccount(user, "Efectivo");
    const primary = async () => (await data.getAccounts(user)).filter((a) => a.isPrimary).map((a) => a.id);
    expect(await primary()).toEqual([bank]);
    await ledger.makePrimary(user, cash);
    expect(await primary()).toEqual([cash]);
    await ledger.makePrimary(other, bank);
    expect(await primary()).toEqual([cash]);
    await ledger.removeAccount(user, cash);
    expect(await primary()).toEqual([bank]);
  });
});
