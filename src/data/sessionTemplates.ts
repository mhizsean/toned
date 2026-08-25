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

export const SESSION_TEMPLATES: SessionTemplate[] = [
  {
    id: "glutes-legs-full-warmup",
    title: "Glutes & Legs – Full Warmup",
    emoji: "🍑",
    description:
      "Wakes up the glutes and hamstrings before heavy compound lifts.",
    focus: "Glutes & Legs",
    category: "pre-workout",
    source: "system",
    durationMin: 10,
    exercises: [
      { name: "Hip Thrust (Smith Machine)", sets: 3, reps: 10 },
      { name: "Romanian Deadlift", sets: 3, reps: 12 },
      { name: "Cable Kickback", sets: 3, reps: 15 },
      { name: "Bulgarian Split Squat", sets: 3, reps: 10 },
      { name: "Walking Lunge", sets: 3, reps: 12 },
    ],
  },
  {
    id: "full-body-activation",
    title: "Full Body Activation",
    emoji: "🤸",
    description: "Prime the whole body so your first working set feels ready.",
    focus: "Full Body",
    category: "pre-workout",
    source: "system",
    durationMin: 10,
    exercises: [
      { name: "World's Greatest Stretch", sets: 2, reps: 8 },
      { name: "Cat-Cow", sets: 2, reps: 10 },
      { name: "Hip Flexor Stretch", sets: 2, reps: 8 },
      { name: "Arm Circles", sets: 2, reps: 12 },
      { name: "Bodyweight Squat", sets: 2, reps: 10 },
    ],
  },
  {
    id: "leg-day-prep",
    title: "Leg Day Prep",
    emoji: "💪",
    description: "Open the hips and fire up the posterior chain before squats.",
    focus: "Glutes & Legs",
    category: "pre-workout",
    source: "system",
    durationMin: 8,
    exercises: [
      { name: "Glute Bridge", sets: 2, reps: 12 },
      { name: "Bodyweight Squat", sets: 2, reps: 10 },
      { name: "Hip Flexor Stretch", sets: 2, reps: 8 },
      { name: "Leg Swings", sets: 2, reps: 10 },
    ],
  },
  {
    id: "upper-body-mobility",
    title: "Upper Body Mobility",
    emoji: "🙆",
    description: "Loosen shoulders and thoracic spine before pressing or pulling.",
    focus: "Upper Body",
    category: "pre-workout",
    source: "system",
    durationMin: 6,
    exercises: [
      { name: "Arm Circles", sets: 2, reps: 12 },
      { name: "Cat-Cow", sets: 2, reps: 10 },
      { name: "Thread the Needle", sets: 2, reps: 8 },
      { name: "Shoulder Opener", sets: 2, reps: 8 },
    ],
  },
  {
    id: "steady-state-treadmill",
    title: "20-min Steady State Treadmill",
    emoji: "🏃",
    description: "Easy aerobic work to build base fitness without frying recovery.",
    focus: "Cardio",
    category: "cardio",
    source: "system",
    durationMin: 20,
    exercises: [{ name: "Treadmill", sets: 1, reps: 20 }],
  },
  {
    id: "hiit-bike",
    title: "10-min HIIT Bike",
    emoji: "🚴",
    description: "Short, sharp intervals when you want cardio done fast.",
    focus: "Cardio",
    category: "cardio",
    source: "system",
    durationMin: 10,
    exercises: [{ name: "Assault Bike", sets: 8, reps: 20 }],
  },
  {
    id: "lower-body-cooldown",
    title: "Lower Body Cooldown",
    emoji: "🧘",
    description: "Downshift the legs and restore range after lower-body work.",
    focus: "Glutes & Legs",
    category: "post-workout",
    source: "system",
    durationMin: 7,
    exercises: [
      { name: "Figure-Four Stretch", sets: 2, reps: 30 },
      { name: "Seated Forward Fold", sets: 2, reps: 30 },
      { name: "Hip Flexor Stretch", sets: 2, reps: 30 },
      { name: "Child's Pose", sets: 2, reps: 40 },
    ],
  },
  {
    id: "full-body-recovery",
    title: "Full Body Recovery",
    emoji: "🌬️",
    description: "Gentle mobility and breathing to close out a hard session.",
    focus: "Full Body",
    category: "post-workout",
    source: "system",
    durationMin: 12,
    exercises: [
      { name: "Child's Pose", sets: 2, reps: 40 },
      { name: "Cat-Cow", sets: 2, reps: 10 },
      { name: "Seated Forward Fold", sets: 2, reps: 30 },
      { name: "Figure-Four Stretch", sets: 2, reps: 30 },
      { name: "Thread the Needle", sets: 2, reps: 8 },
      { name: "Dead Hang", sets: 2, reps: 20 },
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
  if (
    value === "pre-workout" ||
    value === "cardio" ||
    value === "post-workout" ||
    value === "saved"
  ) {
    return value;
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

export function formatSessionTemplateMeta(template: SessionTemplate): string {
  const exerciseLabel =
    template.exercises.length === 1
      ? "1 exercise"
      : `${template.exercises.length} exercises`;
  return `${template.durationMin} min · ${exerciseLabel}`;
}

export function formatSessionTemplateSetReps(
  exercise: SessionTemplateExercise,
): string {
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
