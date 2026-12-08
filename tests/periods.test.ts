import { describe, expect, it } from "vitest";
import { buildRunning, buildSeries, previousPeriod } from "@/lib/periods";

const day = (date: string, income: number, expense: number) => ({ date, income, expense });

describe("periodos", () => {
  it("compara tramos equivalentes", () => {
    expect(previousPeriod({ from: "2026-12-01", to: "2026-12-07" })).toEqual({ from: "2026-11-01", to: "2026-11-07" });
    expect(previousPeriod({ from: "2026-02-01", to: "2026-02-28" })).toEqual({ from: "2026-01-01", to: "2026-01-31" });
    expect(previousPeriod({ from: "2026-03-01", to: "2026-03-30" })).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(previousPeriod({ from: "2026-10-01", to: "2026-12-07" })).toEqual({ from: "2026-07-01", to: "2026-09-07" });
    expect(previousPeriod({ from: "2026-12-03", to: "2026-12-07" })).toEqual({ from: "2026-11-28", to: "2026-12-02" });
  });

  it("agrupa por día, semana o mes sin perder nada", () => {
    const days = [day("2026-10-01", 100, 0), day("2026-10-09", 0, 30), day("2026-12-07", 0, 5)];
    expect(buildSeries(days.slice(0, 1), { from: "2026-10-01", to: "2026-10-03" }).map((p) => p.income)).toEqual([100, 0, 0]);
    expect(buildSeries(days.slice(0, 2), { from: "2026-10-01", to: "2026-10-31" }).map((p) => [p.label, p.income, p.expense])).toEqual([
      ["1 oct", 100, 0],
      ["8 oct", 0, 30],
      ["15 oct", 0, 0],
      ["22 oct", 0, 0],
      ["29 oct", 0, 0],
    ]);
    expect(buildSeries(days, { from: "2026-10-01", to: "2026-12-07" }).map((p) => [p.label, p.expense])).toEqual([["Oct", 30], ["Nov", 0], ["Dic", 5]]);
  });

  it("acumula día por día", () => {
    const points = buildRunning([day("2026-12-01", 100, 10), day("2026-12-03", 0, 5)], { from: "2026-12-01", to: "2026-12-03" });
    expect(points.map((p) => [p.income, p.expense])).toEqual([[100, 10], [100, 10], [100, 15]]);
  });
});
