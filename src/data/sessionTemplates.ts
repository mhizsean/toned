export type SessionTemplateCategory =
  | "pre-workout"
  | "cardio"
  | "post-workout";

export type SessionTemplateSource = "system" | "saved";

export type SessionTemplateFilter =
  | "all"
  | SessionTemplateCategory
  | "saved";

export type SessionTemplateExercise = {
  name: string;
  sets: number;
  reps: number;
  phase?: string;
  durationMin?: number;
  level?: number;
  effortLabel?: string;
  note?: string;
};

export type SessionTemplate = {
  id: string;
  title: string;
  emoji: string;
  description: string;
  focus: string;
  category: SessionTemplateCategory;
  source: SessionTemplateSource;
  durationMin: number;
  exercises: SessionTemplateExercise[];
};

export const SESSION_TEMPLATE_FILTERS: {
  id: SessionTemplateFilter;
  label: string;
}[] = [
  { id: "all", label: "All" },
  { id: "saved", label: "Saved" },
  { id: "pre-workout", label: "Pre-Workout" },
  { id: "cardio", label: "Cardio" },
  { id: "post-workout", label: "Post-Workout" },
];

const TEMPLATE_FILTER_IDS = new Set(
  SESSION_TEMPLATE_FILTERS.map((item) => item.id),
);

function cardioBlock(
  name: string,
  phase: string,
  durationMin: number,
  level: number,
  extra?: Pick<SessionTemplateExercise, "effortLabel" | "note">,
): SessionTemplateExercise {
  return {
    name,
    phase,
    durationMin,
    level,
    sets: 1,
    reps: durationMin,
    ...extra,
  };
}

export const SESSION_TEMPLATES: SessionTemplate[] = [
  {
    id: "glutes-legs-warmup",
    title: "Glutes & Legs – Full Warmup",
    emoji: "🍑",
    description:
      "Activate the glutes, open the hips and prepare your legs for heavy lower-body training.",
    focus: "Glutes & Legs",
    category: "pre-workout",
    source: "system",
    durationMin: 10,
    exercises: [
      { name: "Glute Bridge", sets: 2, reps: 12 },
      { name: "Banded Lateral Walk", sets: 2, reps: 12 },
      { name: "Bodyweight Squat", sets: 2, reps: 10 },
      { name: "Leg Swings", sets: 2, reps: 10 },
      { name: "Hip Flexor Stretch", sets: 2, reps: 8 },
    ],
  },
  {
    id: "upper-body-warmup",
    title: "Upper Body – Full Warmup",
    emoji: "🙆‍♀️",
    description:
      "Loosen the shoulders and activate the upper body before pressing, pulling or lifting.",
    focus: "Upper Body",
    category: "pre-workout",
    source: "system",
    durationMin: 8,
    exercises: [
      { name: "Arm Circles", sets: 2, reps: 10 },
      { name: "Band Pull Apart", sets: 2, reps: 12 },
      { name: "Scapular Push-Up", sets: 2, reps: 10 },
      { name: "Wall Slides", sets: 2, reps: 10 },
    ],
  },
  {
    id: "core-activation",
    title: "Core & Posture Activation",
    emoji: "🧘‍♀️",
    description: "Wake up your core and stabilising muscles before strength training.",
    focus: "Core & Posture",
    category: "pre-workout",
    source: "system",
    durationMin: 8,
    exercises: [
      { name: "Dead Bug", sets: 2, reps: 10 },
      { name: "Bird Dog", sets: 2, reps: 10 },
      { name: "Glute Bridge", sets: 2, reps: 12 },
      { name: "Plank", sets: 2, reps: 30 },
    ],
  },
  {
    id: "lower-body-cooldown",
    title: "Lower Body Cooldown",
    emoji: "🧘",
    description:
      "Release tension from the hips, glutes and legs after lower-body training.",
    focus: "Glutes & Legs",
    category: "post-workout",
    source: "system",
    durationMin: 7,
    exercises: [
      { name: "Standing Quad Stretch", sets: 1, reps: 30 },
      { name: "Seated Hamstring Stretch", sets: 1, reps: 30 },
      { name: "Figure Four Stretch", sets: 1, reps: 30 },
      { name: "Hip Flexor Stretch", sets: 1, reps: 30 },
    ],
  },
  {
    id: "upper-body-cooldown",
    title: "Upper Body Cooldown",
    emoji: "🙆",
    description:
      "Relax the shoulders, chest and upper back after an upper-body session.",
    focus: "Upper Body",
    category: "post-workout",
    source: "system",
    durationMin: 7,
    exercises: [
      { name: "Cross Body Shoulder Stretch", sets: 1, reps: 30 },
      { name: "Doorway Chest Stretch", sets: 1, reps: 30 },
      { name: "Child's Pose", sets: 1, reps: 45 },
      { name: "Neck Side Stretch", sets: 1, reps: 30 },
    ],
  },
  {
    id: "full-body-recovery",
    title: "Full Body Recovery",
    emoji: "🧘‍♂️",
    description:
      "A gentle full-body cooldown to reduce tension and bring your heart rate down.",
    focus: "Full Body",
    category: "post-workout",
    source: "system",
    durationMin: 10,
    exercises: [
      { name: "Child's Pose", sets: 1, reps: 45 },
      { name: "Cat Cow", sets: 1, reps: 10 },
      { name: "Seated Forward Fold", sets: 1, reps: 45 },
      { name: "Figure Four Stretch", sets: 1, reps: 30 },
      { name: "Chest Opener", sets: 1, reps: 30 },
      { name: "Deep Breathing", sets: 1, reps: 60 },
    ],
  },
  {
    id: "steady-state-treadmill",
    title: "20-min Steady State Treadmill",
    emoji: "🏃",
    description:
      "An easy walk at a pace you can talk through. Stay here the whole time — no jogging.",
    focus: "Cardio",
    category: "cardio",
    source: "system",
    durationMin: 20,
    exercises: [
      cardioBlock("Treadmill", "Warmup", 2, 3, { effortLabel: "Speed" }),
      cardioBlock("Treadmill", "Steady", 16, 4, { effortLabel: "Speed" }),
      cardioBlock("Treadmill", "Cool down", 2, 3, { effortLabel: "Speed" }),
    ],
  },
  {
    id: "incline-walk",
    title: "20-min Incline Walk",
    emoji: "🚶‍♀️",
    description:
      "A gentle incline walk. Keep the hill small so you can hold a conversation.",
    focus: "Cardio",
    category: "cardio",
    source: "system",
    durationMin: 20,
    exercises: [
      cardioBlock("Incline Treadmill Walk", "Warmup", 3, 2, {
        effortLabel: "Incline",
      }),
      cardioBlock("Incline Treadmill Walk", "Climb", 14, 4, {
        effortLabel: "Incline",
      }),
      cardioBlock("Incline Treadmill Walk", "Cool down", 3, 2, {
        effortLabel: "Incline",
      }),
    ],
  },
  {
    id: "hiit-bike",
    title: "10-min HIIT Bike",
    emoji: "🚴",
    description:
      "Beginner intervals: short pick-ups with plenty of easy spinning in between.",
    focus: "Cardio",
    category: "cardio",
    source: "system",
    durationMin: 10,
    exercises: [
      cardioBlock("Assault Bike", "Warmup", 2, 3),
      cardioBlock("Assault Bike", "Intervals", 6, 6, {
        note: "15s pick-up / 45s easy × 6",
      }),
      cardioBlock("Assault Bike", "Cool down", 2, 3),
    ],
  },
  {
    id: "stairmaster",
    title: "20-min Stairmaster",
    emoji: "🪜",
    description:
      "Easy climbing with a small bump in the middle. If you can talk, the pace is right.",
    focus: "Cardio",
    category: "cardio",
    source: "system",
    durationMin: 20,
    exercises: [
      cardioBlock("Stairmaster", "Warmup", 3, 3),
      cardioBlock("Stairmaster", "Work", 7, 4),
      cardioBlock("Stairmaster", "Work", 3, 5),
      cardioBlock("Stairmaster", "Work", 4, 4),
      cardioBlock("Stairmaster", "Cool down", 3, 3),
    ],
  },
];

export function getSessionTemplateById(
  id: string | undefined,
): SessionTemplate | undefined {
  if (!id) return undefined;
  return SESSION_TEMPLATES.find((template) => template.id === id);
}

export function parseSessionTemplateFilter(
  value: string | undefined,
): SessionTemplateFilter {
  if (value && TEMPLATE_FILTER_IDS.has(value as SessionTemplateFilter)) {
    return value as SessionTemplateFilter;
  }
  return "all";
}

export function filterSessionTemplates(
  templates: SessionTemplate[],
  filter: SessionTemplateFilter,
): SessionTemplate[] {
  if (filter === "all") return templates;
  if (filter === "saved") {
    return templates.filter((template) => template.source === "saved");
  }
  return templates.filter((template) => template.category === filter);
}

export function hasCardioBlocks(template: SessionTemplate): boolean {
  return (
    template.exercises.length > 0 &&
    template.exercises.every((exercise) => exercise.durationMin != null)
  );
}

export function uniqueTemplateExerciseNames(
  template: SessionTemplate,
): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const exercise of template.exercises) {
    if (seen.has(exercise.name)) continue;
    seen.add(exercise.name);
    names.push(exercise.name);
  }
  return names;
}

export function groupSessionTemplateExercises(
  exercises: SessionTemplateExercise[],
): { phase: string | null; items: SessionTemplateExercise[] }[] {
  const groups: { phase: string | null; items: SessionTemplateExercise[] }[] =
    [];
  for (const exercise of exercises) {
    const phase = exercise.phase ?? null;
    const last = groups[groups.length - 1];
    if (last && last.phase === phase) {
      last.items.push(exercise);
    } else {
      groups.push({ phase, items: [exercise] });
    }
  }
  return groups;
}

export function formatSessionTemplateMeta(template: SessionTemplate): string {
  const count = template.exercises.length;
  const noun = hasCardioBlocks(template)
    ? count === 1
      ? "1 block"
      : `${count} blocks`
    : count === 1
      ? "1 exercise"
      : `${count} exercises`;
  return `${template.durationMin} min · ${noun}`;
}

export function formatSessionTemplateSetReps(
  exercise: SessionTemplateExercise,
): string {
  if (exercise.durationMin != null && exercise.level != null) {
    const label = exercise.effortLabel ?? "Level";
    return `${exercise.durationMin} min · ${label} ${exercise.level}`;
  }
  if (exercise.durationMin != null) {
    return `${exercise.durationMin} min`;
  }
  return `${exercise.sets} × ${exercise.reps}`;
}

export type SessionTemplateSort =
  | "default"
  | "duration-asc"
  | "duration-desc"
  | "title-asc"
  | "title-desc";

export const SESSION_TEMPLATE_SORTS: SessionTemplateSort[] = [
  "default",
  "duration-asc",
  "duration-desc",
  "title-asc",
  "title-desc",
];

export function nextSessionTemplateSort(
  current: SessionTemplateSort,
): SessionTemplateSort {
  const index = SESSION_TEMPLATE_SORTS.indexOf(current);
  const next =
    SESSION_TEMPLATE_SORTS[(index + 1) % SESSION_TEMPLATE_SORTS.length];
  return next ?? "default";
}

export function sortSessionTemplates(
  templates: SessionTemplate[],
  sort: SessionTemplateSort,
): SessionTemplate[] {
  const sorted = [...templates];
  if (sort === "default") return sorted;

  sorted.sort((a, b) => {
    if (sort === "duration-asc") {
      return a.durationMin - b.durationMin || a.title.localeCompare(b.title);
    }
    if (sort === "duration-desc") {
      return b.durationMin - a.durationMin || a.title.localeCompare(b.title);
    }
    if (sort === "title-asc") {
      return a.title.localeCompare(b.title);
    }
    return b.title.localeCompare(a.title);
  });

  return sorted;
}

export function sessionTemplateSortLabel(sort: SessionTemplateSort): string {
  switch (sort) {
    case "duration-asc":
      return "Shortest first";
    case "duration-desc":
      return "Longest first";
    case "title-asc":
      return "A–Z";
    case "title-desc":
      return "Z–A";
    default:
      return "Default order";
  }
}
