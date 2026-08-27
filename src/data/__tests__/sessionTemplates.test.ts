import { describe, expect, it } from "@jest/globals";
import {
  SESSION_TEMPLATES,
  filterSessionTemplates,
  formatSessionTemplateMeta,
  formatSessionTemplateSetReps,
  nextSessionTemplateSort,
  parseSessionTemplateFilter,
  sortSessionTemplates,
} from "../sessionTemplates";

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
    expect(filterSessionTemplates(SESSION_TEMPLATES, "all")).toHaveLength(10);
    expect(
      filterSessionTemplates(SESSION_TEMPLATES, "pre-workout").map((t) => t.id),
    ).toEqual([
      "glutes-legs-warmup",
      "upper-body-warmup",
      "core-activation",
    ]);
    expect(
      filterSessionTemplates(SESSION_TEMPLATES, "cardio").map((t) => t.id),
    ).toEqual([
      "steady-state-treadmill",
      "incline-walk",
      "hiit-bike",
      "stairmaster",
    ]);
    expect(filterSessionTemplates(SESSION_TEMPLATES, "saved")).toEqual([]);
  });

  it("formats duration and exercise count", () => {
    expect(
      formatSessionTemplateMeta(
        SESSION_TEMPLATES.find((t) => t.id === "glutes-legs-warmup")!,
      ),
    ).toBe("10 min · 5 exercises");
    expect(
      formatSessionTemplateMeta(
        SESSION_TEMPLATES.find((t) => t.id === "hiit-bike")!,
      ),
    ).toBe("10 min · 3 blocks");
  });

  it("formats cardio blocks with time and effort", () => {
    const stairmaster = SESSION_TEMPLATES.find((t) => t.id === "stairmaster")!;
    expect(formatSessionTemplateMeta(stairmaster)).toBe("20 min · 5 blocks");
    expect(formatSessionTemplateSetReps(stairmaster.exercises[0]!)).toBe(
      "3 min · Level 3",
    );
    expect(formatSessionTemplateSetReps(stairmaster.exercises[2]!)).toBe(
      "3 min · Level 5",
    );
    expect(
      formatSessionTemplateSetReps(
        SESSION_TEMPLATES.find((t) => t.id === "steady-state-treadmill")!
          .exercises[1]!,
      ),
    ).toBe("16 min · Speed 4");
    expect(
      formatSessionTemplateSetReps(
        SESSION_TEMPLATES.find((t) => t.id === "incline-walk")!.exercises[1]!,
      ),
    ).toBe("14 min · Incline 4");
  });

  it("cycles and sorts by duration and title", () => {
    expect(nextSessionTemplateSort("default")).toBe("duration-asc");
    expect(nextSessionTemplateSort("title-desc")).toBe("default");

    expect(
      sortSessionTemplates(SESSION_TEMPLATES, "duration-asc").map(
        (t) => t.durationMin,
      ),
    ).toEqual([7, 7, 8, 8, 10, 10, 10, 20, 20, 20]);

    expect(
      sortSessionTemplates(SESSION_TEMPLATES, "title-asc")[0]?.title,
    ).toBe("10-min HIIT Bike");
  });
});
