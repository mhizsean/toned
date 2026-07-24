import { describe, it, expect } from "@jest/globals";
import { TEMPLATE_PASTELS, pastelForId } from "../pastelColors";

describe("pastelForId", () => {
  it("returns a pastel from the palette", () => {
    expect(TEMPLATE_PASTELS).toHaveLength(6);
    expect(TEMPLATE_PASTELS).toContain(pastelForId("glutes-legs-full-warmup"));
  });

  it("is stable for the same id", () => {
    expect(pastelForId("hiit-bike")).toBe(pastelForId("hiit-bike"));
  });

  it("can differ across ids", () => {
    const colors = new Set(
      [
        "a",
        "b",
        "c",
        "d",
        "e",
        "f",
        "g",
        "h",
        "i",
        "j",
        "k",
        "l",
      ].map(pastelForId),
    );
    expect(colors.size).toBeGreaterThan(1);
  });
});
