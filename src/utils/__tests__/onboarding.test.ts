import { describe, expect, it } from "@jest/globals";
import {
  canSubmitGetToKnowYou,
  sanitizeAge,
  toggleTrainingGoal,
} from "../onboarding";

describe("sanitizeAge", () => {
  it("keeps up to 3 digits", () => {
    expect(sanitizeAge("2a5b")).toBe("25");
    expect(sanitizeAge("1234")).toBe("123");
    expect(sanitizeAge("")).toBe("");
  });
});

describe("toggleTrainingGoal", () => {
  it("adds and removes goals", () => {
    expect(toggleTrainingGoal([], "tone-up")).toEqual(["tone-up"]);
    expect(toggleTrainingGoal(["tone-up"], "build-muscle")).toEqual([
      "tone-up",
      "build-muscle",
    ]);
    expect(toggleTrainingGoal(["tone-up", "build-muscle"], "tone-up")).toEqual([
      "build-muscle",
    ]);
  });
});

describe("canSubmitGetToKnowYou", () => {
  it("requires a name and at least one goal", () => {
    expect(canSubmitGetToKnowYou("Sam", ["tone-up"])).toBe(true);
    expect(canSubmitGetToKnowYou("  ", ["tone-up"])).toBe(false);
    expect(canSubmitGetToKnowYou("Sam", [])).toBe(false);
  });
});
