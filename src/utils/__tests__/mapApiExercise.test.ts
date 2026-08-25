import { describe, expect, it, beforeEach } from "@jest/globals";
import type { ApiExercise } from "../../api/types/exercise";
import {
  mapApiExercise,
  mapBodyPartToCategory,
  titleCaseLabel,
} from "../mapApiExercise";
import { resetFocusMappingForTests } from "../focusMapping";
import { formatExerciseDisplayName } from "../formatExerciseDisplayName";

function apiExercise(overrides: Partial<ApiExercise> = {}): ApiExercise {
  return {
    id: "barbell-bench-press",
    name: "Barbell Bench Press",
    category: "chest",
    body_part: "chest",
    equipment: "barbell",
    target: "pectorals",
    media_id: null,
    muscle_group: null,
    secondary_muscles: ["triceps"],
    instructions: null,
    instruction_steps: null,
    rep_label: "reps",
    exercise_type: "strength",
    tags: null,
    muscles: ["pectorals", "triceps"],
    steps: ["Lower the bar", "Press up"],
    tips: ["Keep scapula retracted"],
    mistakes: ["Flaring elbows too wide"],
    is_custom: false,
    source: "exercises-dataset",
    user_id: null,
    extra: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("mapBodyPartToCategory", () => {
  beforeEach(() => {
    resetFocusMappingForTests();
  });

  it("maps dataset body parts onto app focuses", () => {
    expect(mapBodyPartToCategory("upper legs", "Squat")).toBe("Glutes & Legs");
    expect(mapBodyPartToCategory("chest", "Bench Press")).toBe("Upper Body");
    expect(mapBodyPartToCategory("waist", "Crunch")).toBe("Core & Posture");
    expect(mapBodyPartToCategory("cardio", "Run")).toBe("Active Recovery");
  });

  it("treats stretch names as active recovery", () => {
    expect(mapBodyPartToCategory("back", "Cat Stretch")).toBe("Active Recovery");
  });
});

describe("mapApiExercise", () => {
  it("title-cases labels and keeps coaching copy", () => {
    const mapped = mapApiExercise(apiExercise());
    expect(mapped.id).toBe("barbell-bench-press");
    expect(mapped.category).toBe("Upper Body");
    expect(mapped.bodyPart).toBe("Chest");
    expect(mapped.equipment).toBe("Barbell");
    expect(mapped.steps).toEqual(["Lower the bar", "Press up"]);
    expect(mapped.muscles).toEqual(["Pectorals", "Triceps"]);
    expect(mapped.tips).toEqual(["Keep scapula retracted"]);
  });

  it("resolves relative image and gif paths from extra", () => {
    const mapped = mapApiExercise(
      apiExercise({
        extra: {
          image: "images/0002-Hy9D21L.jpg",
          gif_url: "videos/0002-Hy9D21L.gif",
          attribution: "© Gym visual — https://gymvisual.com/",
        },
      }),
    );
    expect(mapped.imageUrl).toContain("images/0002-Hy9D21L.jpg");
    expect(mapped.gifUrl).toContain("videos/0002-Hy9D21L.gif");
    expect(mapped.attribution).toContain("Gym visual");
  });
});

describe("titleCaseLabel", () => {
  it("formats dataset slugs", () => {
    expect(titleCaseLabel("upper legs")).toBe("Upper Legs");
    expect(titleCaseLabel("body weight")).toBe("Body Weight");
  });
});

describe("formatExerciseDisplayName", () => {
  it("capitalizes the first letter of each word", () => {
    expect(formatExerciseDisplayName("barbell bench press")).toBe(
      "Barbell Bench Press",
    );
    expect(formatExerciseDisplayName("push-up")).toBe("Push-Up");
  });

  it("leaves already-capitalized names and acronyms intact", () => {
    expect(formatExerciseDisplayName("Hip Thrust (Barbell)")).toBe(
      "Hip Thrust (Barbell)",
    );
    expect(formatExerciseDisplayName("Single Leg RDL")).toBe("Single Leg RDL");
  });
});
