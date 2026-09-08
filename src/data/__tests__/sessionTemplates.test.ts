import { describe, expect, it } from "@jest/globals";
import type { SessionTemplate } from "../sessionTemplates";
import {
  cardioProtocolDuration,
  createCardioBlock,
  filterSessionTemplates,
  formatCardioClock,
  formatSessionTemplateMeta,
  formatSessionTemplateSetReps,
  isCardioTemplate,
  nextSessionTemplateSort,
  parseSessionTemplateFilter,
  pickQuickStartTemplates,
  sortSessionTemplates,
} from "../sessionTemplates";
import {
  CORE_ACTIVATION,
  GLUTES_LEGS_WARMUP,
  HIIT_BIKE,
  STAIRMASTER,
  STEADY_STATE_TREADMILL,
} from "../../test-utils/sessionTemplateFixtures";

const SAMPLE: SessionTemplate[] = [
  { ...GLUTES_LEGS_WARMUP },
  { ...HIIT_BIKE },
  {
    ...STEADY_STATE_TREADMILL,
    id: "incline-walk",
    title: "20-min Incline Walk",
    exercises: [
      {
        name: "Incline Treadmill Walk",
        phase: "Climb",
        durationMin: 14,
        level: 4,
        effortLabel: "Incline",
        sets: 1,
        reps: 14,
      },
    ],
  },
];

describe("sessionTemplates", () => {
  it("parses quick-start tab params", () => {
    expect(parseSessionTemplateFilter("pre-workout")).toBe("pre-workout");
    expect(parseSessionTemplateFilter("cardio")).toBe("cardio");
    expect(parseSessionTemplateFilter("post-workout")).toBe("post-workout");
    expect(parseSessionTemplateFilter("saved")).toBe("saved");
    expect(parseSessionTemplateFilter(undefined)).toBe("all");
    expect(parseSessionTemplateFilter("nope")).toBe("all");
  });

  it("filters by category and saved source", () => {
    expect(filterSessionTemplates(SAMPLE, "all")).toHaveLength(3);
    expect(filterSessionTemplates(SAMPLE, "pre-workout").map((t) => t.id)).toEqual([
      "glutes-legs-warmup",
    ]);
    expect(filterSessionTemplates(SAMPLE, "cardio").map((t) => t.id)).toEqual([
      "hiit-bike",
      "incline-walk",
    ]);
    expect(filterSessionTemplates(SAMPLE, "saved")).toEqual([]);
  });

  it("picks Core & Posture Activation for the pre-workout card", () => {
    const savedCardio = { ...HIIT_BIKE, id: "my-hiit", source: "saved" as const };
    const picks = pickQuickStartTemplates([
      ...SAMPLE,
      CORE_ACTIVATION,
      savedCardio,
    ]);
    expect(picks.map((template) => template.id)).toEqual([
      "core-activation",
      "my-hiit",
    ]);
  });

  it("formats duration and exercise count", () => {
    expect(formatSessionTemplateMeta(GLUTES_LEGS_WARMUP)).toBe(
      "10 min · 5 exercises",
    );
    expect(formatSessionTemplateMeta(HIIT_BIKE)).toBe("10 min · 3 blocks");
  });

  it("formats cardio blocks with time and effort", () => {
    expect(formatSessionTemplateMeta(STAIRMASTER)).toBe("20 min · 5 blocks");
    expect(formatSessionTemplateSetReps(STAIRMASTER.exercises[0]!)).toBe(
      "3 min · Level 3",
    );
    expect(formatSessionTemplateSetReps(STAIRMASTER.exercises[2]!)).toBe(
      "3 min · Level 5",
    );
    expect(
      formatSessionTemplateSetReps(STEADY_STATE_TREADMILL.exercises[1]!),
    ).toBe("16 min · Speed 4");
    expect(
      formatSessionTemplateSetReps(SAMPLE[2]!.exercises[0]!),
    ).toBe("14 min · Incline 4");
  });

  it("cycles and sorts by duration and title", () => {
    expect(nextSessionTemplateSort("default")).toBe("duration-asc");
    expect(nextSessionTemplateSort("title-desc")).toBe("default");

    expect(
      sortSessionTemplates(SAMPLE, "duration-asc").map((t) => t.durationMin),
    ).toEqual([10, 10, 20]);

    expect(sortSessionTemplates(SAMPLE, "title-asc")[0]?.title).toBe(
      "10-min HIIT Bike",
    );
  });

  it("treats cardio category and timed blocks as cardio templates", () => {
    expect(isCardioTemplate(HIIT_BIKE)).toBe(true);
    expect(isCardioTemplate(GLUTES_LEGS_WARMUP)).toBe(false);
    expect(cardioProtocolDuration(HIIT_BIKE.exercises)).toBe(10);
    expect(createCardioBlock({ name: "Treadmill", durationMin: 5 }).durationSec).toBe(
      300,
    );
    expect(formatCardioClock(90)).toBe("1:30");
    expect(formatCardioClock(30)).toBe("30s");
    expect(
      formatSessionTemplateSetReps(
        createCardioBlock({
          durationSec: 90,
          level: 3.5,
          effortLabel: "Speed",
        }),
      ),
    ).toBe("1:30 · Speed 3.5");
  });
});
