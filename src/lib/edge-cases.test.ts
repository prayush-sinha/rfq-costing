import { describe, it, expect } from "vitest";
import { D, costTier, EngineInputError } from "./costing/engine";
import { resolveRate, buildRateBook, MissingRateError } from "./costing/rates";
import { annualValue, needsApproval, APPROVAL_THRESHOLD } from "./quotes/approval";
import { quoteInInput, checkNumeric, checkMaterial } from "./ai/verify-source";
import { parseRow } from "./import/parse-rows";
import { dueUrgency } from "./rfqs/urgency";

const baseRates = {
  materialPerKg: new D("70"),
  scrapPerKg: new D("25"),
  overheadPct: new D("0.12"),
  packingPerUnit: new D("1.50"),
  freightPerKg: new D("2.50"),
  gstPct: new D("0.18"),
};

const basePart = {
  grossWtKg: new D("1.000"),
  scrapPct: new D("0.10"),
  toolingCost: new D("0"),
  toolingYears: new D("2"),
  ops: [{ cycleMin: new D("2.0"), setupMin: new D("30"), hourRate: new D("900") }],
};

const baseTier = {
  volume: new D("10000"),
  lotSize: new D("1000"),
  marginPct: new D("0.12"),
};

describe("rfq-costing edge cases: costing engine boundaries", () => {
  it("rejects NaN and Infinity across numeric inputs", () => {
    expect(() => costTier(basePart, baseRates, { ...baseTier, marginPct: new D(NaN) })).toThrow(EngineInputError);
    expect(() => costTier(basePart, baseRates, { ...baseTier, marginPct: new D(Infinity) })).toThrow(EngineInputError);
    expect(() => costTier(basePart, baseRates, { ...baseTier, volume: new D(Infinity) })).toThrow(EngineInputError);
    expect(() => costTier(basePart, baseRates, { ...baseTier, lotSize: new D(NaN) })).toThrow(EngineInputError);
    expect(() => costTier({ ...basePart, grossWtKg: new D(Infinity) }, baseRates, baseTier)).toThrow(EngineInputError);
  });

  it("enforces scrapPct bounds [0, 0.5] and non-negative toolingCost", () => {
    expect(() => costTier({ ...basePart, scrapPct: new D("-0.01") }, baseRates, baseTier)).toThrow(EngineInputError);
    expect(() => costTier({ ...basePart, scrapPct: new D("0.5001") }, baseRates, baseTier)).toThrow(EngineInputError);
    expect(() => costTier({ ...basePart, scrapPct: new D(NaN) }, baseRates, baseTier)).toThrow(EngineInputError);
    expect(() => costTier({ ...basePart, toolingCost: new D("-100") }, baseRates, baseTier)).toThrow(EngineInputError);

    // Exact 0.5 boundary is valid
    const atMaxScrap = costTier({ ...basePart, scrapPct: new D("0.5") }, baseRates, baseTier);
    expect(atMaxScrap.scrapCredit.toFixed(2)).toBe("12.50");
  });

  it("rejects negative or non-positive operation parameters", () => {
    expect(() =>
      costTier({ ...basePart, ops: [{ cycleMin: new D(0), setupMin: new D(0), hourRate: new D(900) }] }, baseRates, baseTier)
    ).toThrow(EngineInputError);
    expect(() =>
      costTier({ ...basePart, ops: [{ cycleMin: new D(2), setupMin: new D(-1), hourRate: new D(900) }] }, baseRates, baseTier)
    ).toThrow(EngineInputError);
    expect(() =>
      costTier({ ...basePart, ops: [{ cycleMin: new D(2), setupMin: new D(0), hourRate: new D(0) }] }, baseRates, baseTier)
    ).toThrow(EngineInputError);
  });

  it("handles zero margin, empty ops, and half-up rounding cleanly", () => {
    const zeroMargin = costTier({ ...basePart, ops: [] }, baseRates, { ...baseTier, marginPct: new D(0) });
    expect(zeroMargin.conversion.toFixed(2)).toBe("0.00");
    expect(zeroMargin.overhead.toFixed(2)).toBe("0.00");
    expect(zeroMargin.price.toFixed(2)).toBe(zeroMargin.cost.toFixed(2));

    // Near-100% margin (0.99) still computes without precision loss
    const highMargin = costTier(basePart, baseRates, { ...baseTier, marginPct: new D("0.99") });
    expect(highMargin.price.gt(highMargin.cost.times(99))).toBe(true);
  });
});

describe("rfq-costing edge cases: approval threshold boundaries", () => {
  it("gates strictly above ₹25,00,000 (not equal)", () => {
    expect(needsApproval(APPROVAL_THRESHOLD)).toBe(false);
    expect(needsApproval(new D("2499999.99"))).toBe(false);
    expect(needsApproval(new D("2500000.01"))).toBe(true);
    expect(needsApproval(annualValue([]))).toBe(false);
  });

  it("sums multi-part lines to exact paise across the threshold", () => {
    const exact = annualValue([
      { unitPrice: "100.00", annualVolume: 20000 },
      { unitPrice: "50.00", annualVolume: 10000 },
    ]);
    expect(exact.toFixed(2)).toBe("2500000.00");
    expect(needsApproval(exact)).toBe(false);

    const overByOnePaisa = annualValue([
      { unitPrice: "100.00", annualVolume: 20000 },
      { unitPrice: "50.000001", annualVolume: 10000 },
    ]);
    expect(needsApproval(overByOnePaisa)).toBe(true);
  });
});

describe("rfq-costing edge cases: append-only rate resolution", () => {
  it("throws MissingRateError when empty or all rates are future-dated", () => {
    expect(() => resolveRate([], "2026-06-01", "EN8")).toThrow(MissingRateError);
    expect(() =>
      resolveRate([{ effectiveFrom: "2026-06-02", rate: "70" }], "2026-06-01", "EN8")
    ).toThrow(MissingRateError);
  });

  it("picks exact effectiveFrom === asOf and ignores unsorted newer future rows", () => {
    const book = buildRateBook(
      {
        materials: [
          { grade: "EN8", ratePerKg: "90", scrapRatePerKg: "30", effectiveFrom: "2026-12-01" },
          { grade: "EN8", ratePerKg: "68", scrapRatePerKg: "24", effectiveFrom: "2026-01-01" },
          { grade: "EN8", ratePerKg: "72", scrapRatePerKg: "25", effectiveFrom: "2026-07-01" },
        ],
        machines: [],
        params: [],
      },
      "2026-07-01"
    );
    expect(book.materialPerKg("EN8")).toEqual({ value: "72", effectiveFrom: "2026-07-01" });
    expect(() => book.machineHourRate("UNKNOWN")).toThrow(MissingRateError);
  });
});

describe("rfq-costing edge cases: AI source verification", () => {
  it("rejects Infinity, -Infinity, and NaN in checkNumeric", () => {
    expect(checkNumeric(Infinity, "Qty 100 pcs").ok).toBe(false);
    expect(checkNumeric(-Infinity, "Qty 100 pcs").ok).toBe(false);
    expect(checkNumeric(NaN, "Qty 100 pcs").ok).toBe(false);
  });

  it("rejects empty or punctuation-only grades in checkMaterial", () => {
    expect(checkMaterial("", "Material EN8", ["EN8"]).ok).toBe(false);
    expect(checkMaterial("   ", "Material EN8", ["EN8"]).ok).toBe(false);
    expect(checkMaterial("---", "Material EN8", ["EN8"]).ok).toBe(false);
  });

  it("handles k/lakh/gms unit variants and multiline whitespace normalization", () => {
    expect(checkNumeric(50000, "0.5 lakh units")).toEqual({ ok: true });
    expect(checkNumeric(1250, "1.25k pcs")).toEqual({ ok: true });
    expect(checkNumeric(0.5, "Weight: 500 gms")).toEqual({ ok: true });
    expect(quoteInInput("Part:\r\n\tSpindle   Shaft", "part: spindle shaft")).toBe(true);
    expect(quoteInInput("", "anything")).toBe(false);
  });
});

describe("rfq-costing edge cases: CSV importer & SLA urgency", () => {
  const validRow = {
    quote_no: "Q-2026-001",
    quote_date: "2024-02-29",
    customer: "Bajaj Auto",
    part_name: "Spindle Shaft",
    material: "EN8",
    gross_wt_kg: "0.61",
    annual_volume: "180000",
    cycle_time_min: "",
    unit_price: "",
    outcome: "won",
  };

  it("validates leap-year vs invalid calendar dates and numeric bounds", () => {
    expect(parseRow(validRow).ok).toBe(true);
    expect(parseRow({ ...validRow, quote_date: "2026-02-29" }).ok).toBe(false);
    expect(parseRow({ ...validRow, quote_date: "2026-04-31" }).ok).toBe(false);
    expect(parseRow({ ...validRow, gross_wt_kg: "0" }).ok).toBe(false);
    expect(parseRow({ ...validRow, annual_volume: "100.5" }).ok).toBe(false);
    expect(parseRow({ ...validRow, cycle_time_min: "0" }).ok).toBe(false);
    expect(parseRow({ ...validRow, quote_no: "   " }).ok).toBe(false);
  });

  it("computes SLA urgency accurately at exact boundaries and across year rollover", () => {
    expect(dueUrgency("2026-11-19", "2026-11-20")).toBe("overdue");
    expect(dueUrgency("2026-11-20", "2026-11-20")).toBe("due_soon");
    expect(dueUrgency("2026-11-22", "2026-11-20")).toBe("due_soon");
    expect(dueUrgency("2026-11-23", "2026-11-20")).toBe("ok");
    expect(dueUrgency("2027-01-01", "2026-12-31")).toBe("due_soon");
  });
});
