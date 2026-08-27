import { describe, expect, it } from "@jest/globals";
import {
  FULL_BODY_RECOVERY,
  GLUTES_LEGS_WARMUP,
  HIIT_BIKE,
  TEST_SESSION_TEMPLATES,
  UPPER_BODY_COOLDOWN,
  UPPER_BODY_WARMUP,
} from "../../test-utils/sessionTemplateFixtures";
import {
  exerciseNamesFromTemplate,
  groupTemplatesForDaySetup,
  templateMatchesDayFocuses,
} from "../daySetupTemplates";

describe("daySetupTemplates", () => {
  it("matches templates by day focus, including full-body templates", () => {
    expect(templateMatchesDayFocuses(UPPER_BODY_WARMUP, ["Upper Body"])).toBe(
      true,
    );
    expect(templateMatchesDayFocuses(GLUTES_LEGS_WARMUP, ["Upper Body"])).toBe(
      false,
    );
    expect(templateMatchesDayFocuses(FULL_BODY_RECOVERY, ["Upper Body"])).toBe(
      true,
    );
    expect(templateMatchesDayFocuses(HIIT_BIKE, ["Upper Body"])).toBe(false);
    expect(templateMatchesDayFocuses(GLUTES_LEGS_WARMUP, ["Full Body"])).toBe(
      true,
    );
    expect(templateMatchesDayFocuses(UPPER_BODY_WARMUP, [])).toBe(false);
  });

  it("groups matching templates first", () => {
    const { matching, other } = groupTemplatesForDaySetup(
      TEST_SESSION_TEMPLATES,
      ["Upper Body"],
    );

    expect(matching.map((template) => template.id)).toEqual(
      expect.arrayContaining([
        "upper-body-warmup",
        "full-body-recovery",
        "upper-body-cooldown",
      ]),
    );
    expect(matching.map((template) => template.id)).not.toContain(
      "glutes-legs-warmup",
    );
    expect(other.map((template) => template.id)).toEqual(
      expect.arrayContaining(["glutes-legs-warmup", "hiit-bike"]),
    );
    expect(matching).toContainEqual(UPPER_BODY_COOLDOWN);
  });

  it("copies unique canonical names and ignores sets/reps", () => {
    expect(exerciseNamesFromTemplate(GLUTES_LEGS_WARMUP)).toEqual([
      "Glute Bridge (Bodyweight)",
      "Banded Lateral Walk",
      "Bodyweight Squat",
      "Leg Swings",
      "Hip Flexor Stretch",
    ]);
  });

  it("dedupes aliases to one catalogue name", () => {
    expect(
      exerciseNamesFromTemplate({
        ...GLUTES_LEGS_WARMUP,
        exercises: [
          { name: "RDL", sets: 3, reps: 12 },
          { name: "Romanian Deadlift (RDL)", sets: 1, reps: 8 },
        ],
      }),
    ).toEqual(["Romanian Deadlift (RDL)"]);
  });
});
