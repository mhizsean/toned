import { describe, it, expect } from "@jest/globals";
import {
  PRESET_WEIGHTS,
  buildPresetWeights,
  findPresetWeight,
  formatWeightLabel,
  formatWeightPreview,
  parseWeightString,
} from "../weightOptions";

describe("weightOptions", () => {
  it("builds preset weights from 0 in 2.5kg steps", () => {
    expect(PRESET_WEIGHTS[0]).toBe(0);
    expect(PRESET_WEIGHTS[1]).toBe(2.5);
    expect(PRESET_WEIGHTS[2]).toBe(5);
    expect(PRESET_WEIGHTS[PRESET_WEIGHTS.length - 1]).toBe(200);
  });

  it("formats whole and fractional weights", () => {
    expect(formatWeightLabel(0)).toBe("0");
    expect(formatWeightLabel(10)).toBe("10");
    expect(formatWeightLabel(22.5)).toBe("22.5");
    expect(formatWeightPreview(20)).toBe("20 kg");
  });

  it("finds preset weights and rejects custom values", () => {
    expect(findPresetWeight(0)).toBe(0);
    expect(findPresetWeight(20)).toBe(20);
    expect(findPresetWeight(22.5)).toBe(22.5);
    expect(findPresetWeight(21)).toBeNull();
  });

  it("parses valid weight strings", () => {
    expect(parseWeightString("")).toBeNull();
    expect(parseWeightString(".")).toBeNull();
    expect(parseWeightString("20")).toBe(20);
    expect(parseWeightString("22.5")).toBe(22.5);
    expect(parseWeightString("-1")).toBeNull();
  });

  it("respects custom max when building presets", () => {
    expect(buildPresetWeights(2.5, 5)).toEqual([0, 2.5, 5]);
  });
});
