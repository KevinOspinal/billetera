import { describe, expect, it } from "vitest";
import { formatMonth, formatShortDate, isDate, shiftDay, shiftMonth, today, weekStart } from "@/lib/dates";
import { displayAmount, formatMoney, normalizeAmount } from "@/lib/money";
import { movementSchema, newAccountSchema, safePath } from "@/lib/validation";

describe("fechas", () => {
  it("usa el día de Colombia aunque en UTC ya sea mañana", () => {
    expect(today(new Date("2026-12-08T01:00:00Z"))).toBe("2026-12-07");
  });
  it("suma meses y días", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
    expect(weekStart("2026-12-06")).toBe("2026-11-30");
  });
  it("no corre el día al mostrarlo", () => {
    expect(formatShortDate("2026-12-01")).toBe("1 dic");
    expect(formatShortDate("2025-12-31", "2026-12-07")).toBe("31 dic 2025");
    expect(formatMonth("2026-12")).toBe("Diciembre 2026");
  });
  it("rechaza fechas imposibles", () => {
    expect(isDate("2026-02-30")).toBe(false);
    expect(isDate("hola")).toBe(false);
  });
});

describe("montos", () => {
  it.each([
    ["1.250.000", "1250000"],
    ["1250,5", "1250.5"],
    ["12.50", "12.50"],
    ["1.250", "1250"],
    ["1.250,75", "1250.75"],
    ["$ 20.000", "20000"],
    ["007", "7"],
    ["-50", "50"],
    ["abc", ""],
  ])("entiende %s", (typed, expected) => expect(normalizeAmount(typed)).toBe(expected));
  it("muestra miles y decimales", () => {
    expect(displayAmount("1250000")).toBe("1.250.000");
    expect(displayAmount("1250.5")).toBe("1.250,5");
    expect(formatMoney(2000000, "COP").replace(/\s/g, " ")).toBe("$ 2.000.000");
    expect(formatMoney(5000, "COP", { compact: true })).toMatch(/5 mil$/);
  });
});

describe("validación", () => {
  const base = { kind: "expense", accountId: "1", categoryId: "1", description: "", occurredOn: "2026-12-01" };
  it.each(["0", "-50", "abc", "", "NaN", "1e9", "1.234"])("rechaza el monto %s", (amount) => {
    expect(movementSchema.safeParse({ ...base, amount }).success).toBe(false);
  });
  it("acepta un gasto normal y un saldo inicial vacío", () => {
    expect(movementSchema.safeParse({ ...base, amount: "20000" }).success).toBe(true);
    expect(newAccountSchema.parse({ name: "Banco", kind: "bank", currency: "COP", balance: "" }).balance).toBe("0");
  });
  it("solo vuelve a rutas internas tras iniciar sesión", () => {
    expect(safePath("/reports?desde=2026-11-01")).toBe("/reports?desde=2026-11-01");
    for (const bad of ["//malo.com", "/\\malo.com", "https://malo.com", "", null]) expect(safePath(bad)).toBe("/dashboard");
  });
});
