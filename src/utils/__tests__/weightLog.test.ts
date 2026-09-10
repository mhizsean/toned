import { describe, expect, it } from "@jest/globals";
import {
  formatWeighIn,
  formatWeightDelta,
  kgToDisplay,
  maybeSeedWeighIn,
  parseWeighIns,
  upsertWeighInList,
  weightToKg,
} from "../weightLog";

describe("weight conversion", () => {
  it("round-trips kg and lbs", () => {
    expect(weightToKg(70, "kg")).toBe(70);
    expect(kgToDisplay(70, "kg")).toBe(70);
    expect(kgToDisplay(weightToKg(154, "lbs"), "lbs")).toBe(154);
  });

  it("formats current weight and deltas", () => {
    expect(formatWeighIn(70, "kg")).toBe("70kg");
    expect(formatWeightDelta(70, 68, "kg")).toBe("−2kg");
    expect(formatWeightDelta(70, 70, "kg")).toBeNull();
  });
});

describe("parseWeighIns", () => {
  it("drops invalid rows and sorts by date", () => {
    expect(
      parseWeighIns([
        { date: "2026-06-10", weightKg: 69 },
        { date: "nope", weightKg: 80 },
        { date: "2026-06-01", weightKg: 70 },
        { date: "2026-06-01", weightKg: 71 },
        { date: "2026-06-02", weightKg: 0 },
      ]),
    ).toEqual([
      { date: "2026-06-01", weightKg: 71 },
      { date: "2026-06-10", weightKg: 69 },
    ]);
  });
});

describe("maybeSeedWeighIn", () => {
  it("seeds from profile weight when the log is empty", () => {
    expect(maybeSeedWeighIn([], "70", "kg", "2026-06-17")).toEqual({
      date: "2026-06-17",
      weightKg: 70,
    });
    expect(maybeSeedWeighIn([{ date: "2026-06-01", weightKg: 70 }], "68", "kg", "2026-06-17")).toBeNull();
    expect(maybeSeedWeighIn([], "", "kg", "2026-06-17")).toBeNull();
  });
});

describe("upsertWeighInList", () => {
  it("replaces the same calendar day", () => {
    const next = upsertWeighInList(
      [{ date: "2026-06-17", weightKg: 70 }],
      "2026-06-17",
      68.4,
    );
    expect(next).toEqual([{ date: "2026-06-17", weightKg: 68.4 }]);
  });
});
