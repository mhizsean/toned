import { describe, expect, it } from "@jest/globals";
import {
  convertHeight,
  convertWeight,
  formatImperialHeight,
  sanitizeHeightInput,
  sanitizeImperialHeight,
  sanitizeMetricInput,
} from "../metrics";

describe("sanitizeMetricInput", () => {
  it("keeps digits and one decimal", () => {
    expect(sanitizeMetricInput("17a5.2b5")).toBe("175.25");
    expect(sanitizeMetricInput("12.3.4")).toBe("12.34");
  });
});

describe("sanitizeImperialHeight", () => {
  it("lets users type 5'8, 5.8, or 58", () => {
    expect(sanitizeImperialHeight("5'8")).toBe("5'8");
    expect(sanitizeImperialHeight("5.8")).toBe("5'8");
    expect(sanitizeImperialHeight("58")).toBe("5'8");
    expect(sanitizeImperialHeight("5'10")).toBe("5'10");
    expect(sanitizeImperialHeight("510")).toBe("5'10");
    expect(sanitizeImperialHeight("5'")).toBe("5'");
    expect(sanitizeImperialHeight("5")).toBe("5");
  });

  it("caps inches at 11", () => {
    expect(sanitizeImperialHeight("5'12")).toBe("5'11");
  });
});

describe("sanitizeHeightInput", () => {
  it("uses imperial rules for ft and decimal rules for cm", () => {
    expect(sanitizeHeightInput("5.8", "ft")).toBe("5'8");
    expect(sanitizeHeightInput("175.2", "cm")).toBe("175.2");
  });
});

describe("convertHeight", () => {
  it("converts between cm and feet-inches", () => {
    expect(convertHeight("175", "cm", "ft")).toBe("5'9");
    expect(convertHeight("5'8", "ft", "cm")).toBe("172.7");
    expect(convertHeight("5.7", "ft", "cm")).toBe("170.2");
    expect(convertHeight("175", "cm", "cm")).toBe("175");
  });
});

describe("formatImperialHeight", () => {
  it("rounds total inches to feet and inches", () => {
    expect(formatImperialHeight(68)).toBe("5'8");
    expect(formatImperialHeight(69)).toBe("5'9");
  });
});

describe("convertWeight", () => {
  it("converts between kg and lbs", () => {
    expect(convertWeight("70", "kg", "lbs")).toBe("154.3");
    expect(convertWeight("154.3", "lbs", "kg")).toBe("70");
  });
});
