import { beforeEach, describe, expect, it } from "@jest/globals";
import {
  applyFocusMappingResponse,
  mapBodyPartToCategory,
  resetFocusMappingForTests,
} from "../focusMapping";

describe("focusMapping", () => {
  beforeEach(() => {
    resetFocusMappingForTests();
  });

  it("uses the default backend-aligned mapping", () => {
    expect(mapBodyPartToCategory("upper legs", "Squat")).toBe("Glutes & Legs");
    expect(mapBodyPartToCategory("chest", "Bench Press")).toBe("Upper Body");
    expect(mapBodyPartToCategory("waist", "Crunch")).toBe("Core & Posture");
    expect(mapBodyPartToCategory("cardio", "Run")).toBe("Active Recovery");
  });

  it("treats stretch names as active recovery by default", () => {
    expect(mapBodyPartToCategory("back", "Cat Stretch")).toBe("Active Recovery");
  });

  it("applies GET /exercises/focuses payload", () => {
    applyFocusMappingResponse({
      focuses: ["Upper Body", "Active Recovery"],
      mapping: {
        "Upper Body": {
          body_parts: ["chest"],
          match_stretch_names: false,
        },
        "Active Recovery": {
          body_parts: ["cardio"],
          match_stretch_names: true,
        },
        "Glutes & Legs": {
          body_parts: ["upper legs", "lower legs"],
          match_stretch_names: false,
        },
        "Core & Posture": {
          body_parts: ["waist", "neck"],
          match_stretch_names: false,
        },
        "Full Body": {
          body_parts: null,
          match_stretch_names: false,
        },
      },
    });

    expect(mapBodyPartToCategory("chest", "Press")).toBe("Upper Body");
    expect(mapBodyPartToCategory("back", "Neck Stretch")).toBe("Active Recovery");
  });
});
