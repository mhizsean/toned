import { describe, expect, it } from "@jest/globals";
import { EMPTY_PROFILE } from "../../types/profile";
import {
  buildGoalsRows,
  EMPTY_VALUE,
  formatBodyGoal,
  formatFrequency,
  formatHeight,
  formatProfileDemographics,
  formatTrainLocation,
} from "../profileDisplay";

describe("profileDisplay", () => {
  it("formats demographics", () => {
    expect(
      formatProfileDemographics({
        ...EMPTY_PROFILE,
        age: "28",
        gender: "male",
      }),
    ).toBe("28 · Male");
    expect(
      formatProfileDemographics({
        ...EMPTY_PROFILE,
        age: "28",
      }),
    ).toBe("28");
    expect(
      formatProfileDemographics({
        ...EMPTY_PROFILE,
        email: "sean@example.com",
      }),
    ).toBe("sean@example.com");
  });

  it("always builds goals rows including empty placeholders", () => {
    expect(buildGoalsRows(EMPTY_PROFILE)).toEqual([
      { label: "Primary goal", value: EMPTY_VALUE },
      { label: "Experience", value: EMPTY_VALUE },
      { label: "Frequency", value: EMPTY_VALUE },
      { label: "Session length", value: EMPTY_VALUE },
    ]);
    expect(
      buildGoalsRows({
        ...EMPTY_PROFILE,
        goals: ["tone-up"],
        experience: "intermediate",
        frequency: "3-4x",
        sessionLength: "45",
      }),
    ).toEqual([
      { label: "Primary goal", value: "🎯 Tone Up" },
      { label: "Experience", value: "Intermediate" },
      { label: "Frequency", value: "3-4 days / week" },
      { label: "Session length", value: "45 min" },
    ]);
  });

  it("formats body goal, frequency, and train location", () => {
    expect(
      formatBodyGoal({
        ...EMPTY_PROFILE,
        bodyGoal: "Lose 5kg",
        bodyGoalDate: "Dec",
      }),
    ).toBe("Lose 5kg by Dec");
    expect(formatFrequency({ ...EMPTY_PROFILE, frequency: "daily" })).toBe(
      "Daily",
    );
    expect(formatFrequency(EMPTY_PROFILE)).toBe(EMPTY_VALUE);
    expect(
      formatTrainLocation({
        ...EMPTY_PROFILE,
        trainLocation: "commercial",
      }),
    ).toBe("🏋️ Commercial Gym");
  });

  it("formats height as feet-inches when unit is ft", () => {
    expect(
      formatHeight({
        ...EMPTY_PROFILE,
        height: "5'8",
        heightUnit: "ft",
      }),
    ).toBe("5'8");
    expect(
      formatHeight({
        ...EMPTY_PROFILE,
        height: "175",
        heightUnit: "cm",
      }),
    ).toBe("175 cm");
  });
});
