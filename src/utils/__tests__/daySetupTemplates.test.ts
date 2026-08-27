import { describe, expect, it } from "@jest/globals";
import { SESSION_TEMPLATES } from "../../data/sessionTemplates";
import {
  exerciseNamesFromTemplate,
  groupTemplatesForDaySetup,
  templateMatchesDayFocuses,
} from "../daySetupTemplates";

const upperWarmup = SESSION_TEMPLATES.find(
  (template) => template.id === "upper-body-warmup",
)!;
const glutesWarmup = SESSION_TEMPLATES.find(
  (template) => template.id === "glutes-legs-warmup",
)!;
const fullBody = SESSION_TEMPLATES.find(
  (template) => template.id === "full-body-recovery",
)!;
const cardio = SESSION_TEMPLATES.find(
  (template) => template.id === "hiit-bike",
)!;

describe("daySetupTemplates", () => {
  it("matches templates by day focus, including full-body templates", () => {
    expect(templateMatchesDayFocuses(upperWarmup, ["Upper Body"])).toBe(true);
    expect(templateMatchesDayFocuses(glutesWarmup, ["Upper Body"])).toBe(false);
    expect(templateMatchesDayFocuses(fullBody, ["Upper Body"])).toBe(true);
    expect(templateMatchesDayFocuses(cardio, ["Upper Body"])).toBe(false);
    expect(templateMatchesDayFocuses(glutesWarmup, ["Full Body"])).toBe(true);
    expect(templateMatchesDayFocuses(upperWarmup, [])).toBe(false);
  });

  it("groups matching templates first", () => {
    const { matching, other } = groupTemplatesForDaySetup(SESSION_TEMPLATES, [
      "Upper Body",
    ]);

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
  });

  it("copies unique canonical names and ignores sets/reps", () => {
    expect(exerciseNamesFromTemplate(glutesWarmup)).toEqual([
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
        ...glutesWarmup,
        exercises: [
          { name: "RDL", sets: 3, reps: 12 },
          { name: "Romanian Deadlift (RDL)", sets: 1, reps: 8 },
        ],
      }),
    ).toEqual(["Romanian Deadlift (RDL)"]);
  });
});
