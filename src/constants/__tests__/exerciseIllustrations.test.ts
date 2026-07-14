import { describe, it, expect } from "@jest/globals";
import {
  getIllustrationKeyForCategory,
  getIllustrationKeyForExercise,
} from "../exerciseIllustrations";

describe("exerciseIllustrations", () => {
  it("maps categories to illustration keys", () => {
    expect(getIllustrationKeyForCategory("Glutes & Legs")).toBe("glutes_legs");
    expect(getIllustrationKeyForCategory("Upper Body")).toBe("upper_body");
    expect(getIllustrationKeyForCategory("Core & Posture")).toBe("core_posture");
    expect(getIllustrationKeyForCategory("Full Body")).toBe("full_body");
    expect(getIllustrationKeyForCategory("Active Recovery")).toBe(
      "active_recovery",
    );
  });

  it("resolves squat-style work to glutes_legs via catalogue", () => {
    expect(getIllustrationKeyForExercise("Sumo Squat (Dumbbell)")).toBe(
      "glutes_legs",
    );
  });

  it("resolves pull work to upper_body via catalogue", () => {
    expect(getIllustrationKeyForExercise("Lat Pulldown (Cable)")).toBe(
      "upper_body",
    );
  });

  it("allows backend override keys", () => {
    expect(
      getIllustrationKeyForExercise("Sumo Squat (Dumbbell)", "full_body"),
    ).toBe("full_body");
  });
});
