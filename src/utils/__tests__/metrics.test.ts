import { describe, expect, it } from "@jest/globals";
import {
  convertHeight,
  convertWeight,
  sanitizeMetricInput,
} from "../metrics";

describe("sanitizeMetricInput", () => {
  it("keeps digits and one decimal", () => {
    expect(sanitizeMetricInput("17a5.2b5")).toBe("175.25");
    expect(sanitizeMetricInput("12.3.4")).toBe("12.34");
  });
});

describe("convertHeight", () => {
  it("converts between cm and ft", () => {
    expect(convertHeight("175", "cm", "ft")).toBe("5.7");
    expect(convertHeight("5.7", "ft", "cm")).toBe("173.7");
    expect(convertHeight("175", "cm", "cm")).toBe("175");
  });
});

describe("convertWeight", () => {
  it("converts between kg and lbs", () => {
    expect(convertWeight("70", "kg", "lbs")).toBe("154.3");
    expect(convertWeight("154.3", "lbs", "kg")).toBe("70");
  });
});
