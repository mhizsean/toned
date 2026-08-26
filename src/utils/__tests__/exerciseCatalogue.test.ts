import { describe, it, expect } from "@jest/globals";
import {
  filterCategoriesBySearch,
  filterLibraryByTag,
  filterPlannedExercisesByFocuses,
  findExercise,
  formatRepLabel,
  getActiveLibraryTags,
  getLibraryExercisesForFocuses,
  getMergedCatalogue,
  getRepInputPlaceholder,
  groupCatalogueByCategory,
  groupExercisesAlphabetically,
  isDuplicateExerciseName,
  isTimedExercise,
  normalizeExerciseNames,
  normalizeLibraryItems,
  migrateCustomExercises,
  resolveExerciseName,
  slugifyExerciseName,
  syncCustomExercises,
  syncRemoteCatalogue,
} from "../exerciseCatalogue";

describe("slugifyExerciseName", () => {
  it("creates a url-safe id from an exercise name", () => {
    expect(slugifyExerciseName("Romanian Deadlift (RDL)")).toBe(
      "romanian-deadlift-rdl",
    );
    expect(slugifyExerciseName("Child's Pose")).toBe("childs-pose");
  });
});

describe("resolveExerciseName", () => {
  it("resolves legacy aliases to canonical names", () => {
    expect(resolveExerciseName("RDL")).toBe("Romanian Deadlift (RDL)");
    expect(resolveExerciseName("Hip Thrust (Smith)")).toBe(
      "Hip Thrust (Smith Machine)",
    );
  });

  it("returns the input when no alias exists", () => {
    expect(resolveExerciseName("Push-Up")).toBe("Push-Up");
  });
});

describe("findExercise", () => {
  beforeEach(() => {
    syncCustomExercises([]);
    syncRemoteCatalogue([]);
  });

  it("finds exercises by canonical name", () => {
    const exercise = findExercise("Push-Up");
    expect(exercise?.name).toBe("Push-Up");
    expect(exercise?.category).toBe("Upper Body");
  });

  it("finds exercises by alias", () => {
    expect(findExercise("RDL")?.name).toBe("Romanian Deadlift (RDL)");
  });

  it("returns undefined for unknown names", () => {
    expect(findExercise("Not A Real Exercise")).toBeUndefined();
    expect(findExercise(null)).toBeUndefined();
  });

  it("enriches timed exercises with seconds repLabel", () => {
    expect(findExercise("Plank")?.repLabel).toBe("seconds");
    expect(findExercise("Jump Rope")?.repLabel).toBe("seconds");
  });

  it("infers home-friendly tag for bodyweight equipment", () => {
    expect(findExercise("Push-Up")?.tags).toContain("home-friendly");
  });

  it("finds synced custom exercises", () => {
    syncCustomExercises([
      {
        id: null,
        name: "Nordic Curl",
        category: "Glutes & Legs",
        equipment: "Bodyweight",
        repLabel: "reps",
      },
    ]);

    const exercise = findExercise("Nordic Curl");
    expect(exercise?.isCustom).toBe(true);
    expect(exercise?.category).toBe("Glutes & Legs");
    expect(exercise?.id).toBe("custom-nordic-curl");
    expect(exercise?.steps).toEqual([]);
  });

  it("maps custom notes onto info steps", () => {
    syncCustomExercises([
      {
        id: null,
        name: "Nordic Curl",
        category: "Glutes & Legs",
        equipment: "Bodyweight",
        repLabel: "reps",
        notes: "Keep hips high.",
      },
    ]);

    expect(findExercise("Nordic Curl")?.steps).toEqual(["Keep hips high."]);
  });

  it("uses the server id for synced custom exercises", () => {
    syncCustomExercises([
      {
        id: "custom-1",
        name: "Nordic Curl",
        category: "Glutes & Legs",
        equipment: "Bodyweight",
        repLabel: "reps",
      },
    ]);

    expect(findExercise("Nordic Curl")?.id).toBe("custom-1");
  });

  it("prefers the remote catalogue once synced", () => {
    syncRemoteCatalogue([
      {
        name: "Cable Fly",
        category: "Upper Body",
        bodyPart: "Chest",
        equipment: "Cable",
        repLabel: "reps",
        muscles: ["chest"],
        steps: ["Open the arms"],
        tips: [],
        mistakes: [],
      },
    ]);

    expect(findExercise("Cable Fly")?.bodyPart).toBe("Chest");
    expect(getMergedCatalogue().map((item) => item.name)).toContain("Cable Fly");
    expect(getMergedCatalogue().map((item) => item.name)).not.toContain(
      "Push-Up",
    );
    syncRemoteCatalogue([]);
  });

  it("does not list bundled exercises before a remote sync", () => {
    syncRemoteCatalogue([]);
    expect(getMergedCatalogue().map((item) => item.name)).not.toContain(
      "Push-Up",
    );
    expect(getMergedCatalogue().map((item) => item.name)).not.toContain(
      "Arnold Press",
    );
  });

  it("fills empty remote tips from the bundled catalogue", () => {
    syncRemoteCatalogue([
      {
        name: "Push-Up",
        category: "Upper Body",
        equipment: "Bodyweight",
        repLabel: "reps",
        muscles: ["chest"],
        steps: ["Lower and press"],
        tips: [],
        mistakes: [],
      },
    ]);

    const exercise = findExercise("Push-Up");
    expect(exercise?.tips.length).toBeGreaterThan(0);
    expect(exercise?.mistakes.length).toBeGreaterThan(0);
    syncRemoteCatalogue([]);
  });
});

describe("isTimedExercise", () => {
  it("returns true for timed catalogue entries", () => {
    expect(isTimedExercise(findExercise("Plank"))).toBe(true);
  });

  it("returns false for standard strength exercises", () => {
    expect(isTimedExercise(findExercise("Hip Thrust (Barbell)"))).toBe(false);
  });
});

describe("getRepInputPlaceholder", () => {
  it("returns the correct placeholder per rep label", () => {
    expect(getRepInputPlaceholder("seconds")).toBe("add time");
    expect(getRepInputPlaceholder("per leg")).toBe("reps/leg");
    expect(getRepInputPlaceholder(undefined)).toBe("reps");
  });
});

describe("formatRepLabel", () => {
  it("returns human-readable labels", () => {
    expect(formatRepLabel("seconds")).toBe("Timed");
    expect(formatRepLabel("per leg")).toBe("Per leg");
    expect(formatRepLabel("reps")).toBe("Reps");
  });
});

describe("filterPlannedExercisesByFocuses", () => {
  beforeEach(() => {
    syncCustomExercises([]);
  });

  const exercises = [
    { name: "Hip Thrust (Barbell)" },
    { name: "Push-Up" },
    { name: "Plank" },
  ];

  it("returns empty when no focuses selected", () => {
    expect(filterPlannedExercisesByFocuses(exercises, [])).toEqual([]);
  });

  it("keeps exercises matching selected focuses", () => {
    expect(
      filterPlannedExercisesByFocuses(exercises, ["Glutes & Legs"]),
    ).toEqual([{ name: "Hip Thrust (Barbell)" }]);
  });

  it("keeps exercises from any selected focus", () => {
    const result = filterPlannedExercisesByFocuses(exercises, [
      "Upper Body",
      "Core & Posture",
    ]);
    expect(result).toEqual([{ name: "Push-Up" }, { name: "Plank" }]);
  });
});

describe("getLibraryExercisesForFocuses", () => {
  beforeEach(() => {
    syncCustomExercises([
      {
        id: null,
        name: "Nordic Curl",
        category: "Glutes & Legs",
        equipment: "Bodyweight",
        repLabel: "reps",
      },
    ]);
  });

  it("returns custom library exercises that match selected focuses", () => {
    const result = getLibraryExercisesForFocuses(
      ["Nordic Curl", "Push-Up"],
      ["Glutes & Legs"],
    );
    expect(result.map((exercise) => exercise.name)).toEqual(["Nordic Curl"]);
  });

  it("returns the full library when Full Body is selected", () => {
    const result = getLibraryExercisesForFocuses(
      ["Nordic Curl", "Push-Up"],
      ["Full Body"],
    );
    expect(result.map((exercise) => exercise.name)).toEqual([
      "Nordic Curl",
      "Push-Up",
    ]);
  });
});

describe("isDuplicateExerciseName", () => {
  beforeEach(() => {
    syncCustomExercises([]);
  });

  it("detects built-in catalogue duplicates", () => {
    expect(isDuplicateExerciseName("Push-Up")).toBe(true);
  });

  it("detects synced custom duplicates", () => {
    syncCustomExercises([
      {
        id: null,
        name: "Nordic Curl",
        category: "Glutes & Legs",
        equipment: "Bodyweight",
        repLabel: "reps",
      },
    ]);
    expect(isDuplicateExerciseName("nordic curl")).toBe(true);
    expect(isDuplicateExerciseName("nordic curl", "Nordic Curl")).toBe(false);
  });
});

describe("normalizeExerciseNames", () => {
  it("resolves aliases and deduplicates", () => {
    expect(
      normalizeExerciseNames(["RDL", "Romanian Deadlift (RDL)", "Push-Up"]),
    ).toEqual(["Romanian Deadlift (RDL)", "Push-Up"]);
  });

  it("preserves unknown names", () => {
    expect(normalizeExerciseNames(["Custom Move"])).toEqual(["Custom Move"]);
  });
});

describe("normalizeLibraryItems", () => {
  it("migrates legacy name-only storage", () => {
    expect(normalizeLibraryItems(["RDL", "Push-Up", "RDL"])).toEqual([
      { id: null, name: "Romanian Deadlift (RDL)" },
      { id: null, name: "Push-Up" },
    ]);
  });

  it("keeps catalogue ids and canonicalizes names", () => {
    expect(
      normalizeLibraryItems([{ id: "0662", name: "push-up" }]),
    ).toEqual([{ id: "0662", name: "Push-Up" }]);
  });
});

describe("migrateCustomExercises", () => {
  it("fills a null id for legacy custom rows", () => {
    expect(
      migrateCustomExercises([
        {
          name: "Nordic Curl",
          category: "Glutes & Legs",
          equipment: "Bodyweight",
          repLabel: "reps",
        },
      ]),
    ).toEqual([
      {
        id: null,
        name: "Nordic Curl",
        category: "Glutes & Legs",
        equipment: "Bodyweight",
        repLabel: "reps",
        notes: "",
      },
    ]);
  });

  it("keeps a server id when present", () => {
    expect(
      migrateCustomExercises([
        {
          id: "custom-1",
          name: "Nordic Curl",
          category: "Glutes & Legs",
          equipment: "Bodyweight",
          repLabel: "reps",
        },
      ])[0].id,
    ).toBe("custom-1");
  });
});

describe("filterLibraryByTag", () => {
  const library = ["Push-Up", "Jump Rope", "Face Pull (Cable)"];

  it("returns all names when no tag filter", () => {
    expect(filterLibraryByTag(library, null)).toEqual(library);
  });

  it("filters by cardio tag", () => {
    expect(filterLibraryByTag(library, "cardio")).toEqual(["Jump Rope"]);
  });

  it("filters by home-friendly tag", () => {
    expect(filterLibraryByTag(library, "home-friendly")).toContain("Push-Up");
  });
});

describe("getActiveLibraryTags", () => {
  it("returns only tags present in the library", () => {
    const tags = getActiveLibraryTags(["Push-Up", "Jump Rope"]);
    expect(tags).toContain("home-friendly");
    expect(tags).toContain("cardio");
    expect(tags).not.toContain("recovery");
  });
});

describe("groupCatalogueByCategory", () => {
  it("groups exercises by category and sorts names", () => {
    const grouped = groupCatalogueByCategory([
      { category: "Upper Body", name: "Push-Up" },
      { category: "Upper Body", name: "Pull-Up" },
      { category: "Glutes & Legs", name: "Hip Thrust (Barbell)" },
    ]);

    expect(grouped["Upper Body"]).toEqual(["Pull-Up", "Push-Up"]);
    expect(grouped["Glutes & Legs"]).toEqual(["Hip Thrust (Barbell)"]);
  });
});

describe("filterCategoriesBySearch", () => {
  const categories = {
    "Upper Body": ["Push-Up", "Pull-Up"],
    "Glutes & Legs": ["Hip Thrust (Barbell)"],
  };

  it("returns all categories when search is empty", () => {
    expect(filterCategoriesBySearch(categories, "")).toEqual(categories);
  });

  it("filters exercises by case-insensitive search", () => {
    expect(filterCategoriesBySearch(categories, "push")).toEqual({
      "Upper Body": ["Push-Up"],
    });
  });

  it("omits categories with no matches", () => {
    expect(filterCategoriesBySearch(categories, "plank")).toEqual({});
  });
});

describe("groupExercisesAlphabetically", () => {
  const stub = (
    name: string,
    category: "Upper Body" | "Core & Posture" = "Upper Body",
  ) => ({
    name,
    category,
    equipment: "Bodyweight",
    repLabel: "reps" as const,
    muscles: [] as string[],
    steps: [] as string[],
    tips: [] as string[],
    mistakes: [] as string[],
  });

  it("groups and sorts exercises by first letter", () => {
    const groups = groupExercisesAlphabetically([
      stub("Push-Up"),
      stub("Ab Wheel", "Core & Posture"),
      stub("Arnold Press"),
      stub("Plank", "Core & Posture"),
    ]);

    expect(groups.map((group) => group.letter)).toEqual(["A", "P"]);
    expect(groups[0].exercises.map((ex) => ex.name)).toEqual([
      "Ab Wheel",
      "Arnold Press",
    ]);
    expect(groups[1].exercises.map((ex) => ex.name)).toEqual([
      "Plank",
      "Push-Up",
    ]);
  });

  it("filters by search", () => {
    const groups = groupExercisesAlphabetically(
      [stub("Push-Up"), stub("Arnold Press")],
      "push",
    );
    expect(groups).toHaveLength(1);
    expect(groups[0].exercises.map((ex) => ex.name)).toEqual(["Push-Up"]);
  });
});
