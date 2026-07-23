import {
  describe,
  expect,
  it,
} from "@jest/globals";
import {
  SESSION_TEMPLATES,
  filterSessionTemplates,
  formatSessionTemplateMeta,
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
    expect(filterSessionTemplates(SESSION_TEMPLATES, "all")).toHaveLength(8);
    expect(
      filterSessionTemplates(SESSION_TEMPLATES, "pre-workout").every(
        (t) => t.category === "pre-workout",
      ),
    ).toBe(true);
    expect(
      filterSessionTemplates(SESSION_TEMPLATES, "cardio").map((t) => t.id),
    ).toEqual(["steady-state-treadmill", "hiit-bike"]);
    expect(
      filterSessionTemplates(SESSION_TEMPLATES, "saved").every(
        (t) => t.source === "saved",
      ),
    ).toBe(true);
  });

  it("formats duration and exercise count", () => {
    expect(
      formatSessionTemplateMeta(
        SESSION_TEMPLATES.find((t) => t.id === "full-body-activation")!,
      ),
    ).toBe("10 min · 5 exercises");
    expect(
      formatSessionTemplateMeta(
        SESSION_TEMPLATES.find((t) => t.id === "hiit-bike")!,
      ),
    ).toBe("10 min · 1 exercise");
  });

  it("cycles and sorts by duration and title", () => {
    expect(nextSessionTemplateSort("default")).toBe("duration-asc");
    expect(nextSessionTemplateSort("title-desc")).toBe("default");

    expect(
      sortSessionTemplates(SESSION_TEMPLATES, "duration-asc").map(
        (t) => t.durationMin,
      ),
    ).toEqual([6, 7, 8, 10, 10, 10, 12, 20]);

    expect(
      sortSessionTemplates(SESSION_TEMPLATES, "title-asc")[0]?.title,
    ).toBe("10-min HIIT Bike");
  });
});
