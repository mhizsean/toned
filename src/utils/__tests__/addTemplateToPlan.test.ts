import { describe, expect, it } from "@jest/globals";
import { GLUTES_LEGS_WARMUP, HIIT_BIKE } from "../test-utils/sessionTemplateFixtures";
import { dayScheduleFromTemplate } from "../addTemplateToPlan";
import type { DaySchedule } from "../../types";

describe("dayScheduleFromTemplate", () => {
  it("fills an empty day with the template exercises", () => {
    const day = dayScheduleFromTemplate({
      template: GLUTES_LEGS_WARMUP,
      mode: "merge",
      dayType: "home",
    });

    expect(day.type).toBe("home");
    expect(day.focuses).toEqual(["Glutes & Legs"]);
    expect(day.exercises.map((exercise) => exercise.name)).toEqual([
      "Glute Bridge (Bodyweight)",
      "Banded Lateral Walk",
      "Bodyweight Squat",
      "Leg Swings",
      "Hip Flexor Stretch",
    ]);
  });

  it("merges new exercises onto an existing day without duplicates", () => {
    const existing: DaySchedule = {
      type: "gym",
      focuses: ["Upper Body"],
      exercises: [{ name: "Glute Bridge (Bodyweight)" }, { name: "Push-Up" }],
    };

    const day = dayScheduleFromTemplate({
      template: GLUTES_LEGS_WARMUP,
      existing,
      mode: "merge",
      dayType: "home",
    });

    expect(day.type).toBe("gym");
    expect(day.focuses).toEqual(["Upper Body", "Glutes & Legs"]);
    expect(day.exercises.map((exercise) => exercise.name)).toEqual([
      "Glute Bridge (Bodyweight)",
      "Push-Up",
      "Banded Lateral Walk",
      "Bodyweight Squat",
      "Leg Swings",
      "Hip Flexor Stretch",
    ]);
  });

  it("replaces an existing day with the template", () => {
    const existing: DaySchedule = {
      type: "gym",
      focuses: ["Upper Body"],
      exercises: [{ name: "Push-Up" }],
    };

    const day = dayScheduleFromTemplate({
      template: GLUTES_LEGS_WARMUP,
      existing,
      mode: "replace",
      dayType: "home",
    });

    expect(day.type).toBe("home");
    expect(day.focuses).toEqual(["Upper Body"]);
    expect(day.exercises.map((exercise) => exercise.name)).toEqual([
      "Glute Bridge (Bodyweight)",
      "Banded Lateral Walk",
      "Bodyweight Squat",
      "Leg Swings",
      "Hip Flexor Stretch",
    ]);
  });

  it("uses Full Body when the template focus is not a plan category", () => {
    const day = dayScheduleFromTemplate({
      template: HIIT_BIKE,
      mode: "replace",
      dayType: "gym",
    });

    expect(day.focuses).toEqual(["Full Body"]);
    expect(day.exercises.map((exercise) => exercise.name)).toEqual(["Assault Bike"]);
  });
});
