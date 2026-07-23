export type SessionTemplateCategory =
  | "pre-workout"
  | "cardio"
  | "post-workout";

export type SessionTemplateSource = "system" | "saved";

export type SessionTemplateFilter =
  | "all"
  | SessionTemplateCategory
  | "saved";

export type SessionTemplate = {
  id: string;
  title: string;
  emoji: string;
  category: SessionTemplateCategory;
  source: SessionTemplateSource;
  durationMin: number;
  exercises: { name: string }[];
};

export const SESSION_TEMPLATE_FILTERS: {
  id: SessionTemplateFilter;
  label: string;
}[] = [
  { id: "all", label: "All" },
  { id: "pre-workout", label: "Pre-Workout" },
  { id: "cardio", label: "Cardio" },
  { id: "post-workout", label: "Post-Workout" },
  { id: "saved", label: "Saved" },
];

export const SESSION_TEMPLATES: SessionTemplate[] = [
  {
    id: "full-body-activation",
    title: "Full Body Activation",
    emoji: "🤸",
    category: "pre-workout",
    source: "system",
    durationMin: 10,
    exercises: [
      { name: "World's Greatest Stretch" },
      { name: "Cat-Cow" },
      { name: "Hip Flexor Stretch" },
      { name: "Arm Circles" },
      { name: "Bodyweight Squat" },
    ],
  },
  {
    id: "leg-day-prep",
    title: "Leg Day Prep",
    emoji: "💪",
    category: "pre-workout",
    source: "saved",
    durationMin: 8,
    exercises: [
      { name: "Glute Bridge" },
      { name: "Bodyweight Squat" },
      { name: "Hip Flexor Stretch" },
      { name: "Leg Swings" },
    ],
  },
  {
    id: "upper-body-mobility",
    title: "Upper Body Mobility",
    emoji: "🙆",
    category: "pre-workout",
    source: "system",
    durationMin: 6,
    exercises: [
      { name: "Arm Circles" },
      { name: "Cat-Cow" },
      { name: "Thread the Needle" },
      { name: "Shoulder Opener" },
    ],
  },
  {
    id: "steady-state-treadmill",
    title: "20-min Steady State Treadmill",
    emoji: "🏃",
    category: "cardio",
    source: "system",
    durationMin: 20,
    exercises: [{ name: "Treadmill" }],
  },
  {
    id: "hiit-bike",
    title: "10-min HIIT Bike",
    emoji: "🚴",
    category: "cardio",
    source: "saved",
    durationMin: 10,
    exercises: [{ name: "Assault Bike" }],
  },
  {
    id: "lower-body-cooldown",
    title: "Lower Body Cooldown",
    emoji: "🧘",
    category: "post-workout",
    source: "system",
    durationMin: 7,
    exercises: [
      { name: "Figure-Four Stretch" },
      { name: "Seated Forward Fold" },
      { name: "Hip Flexor Stretch" },
      { name: "Child's Pose" },
    ],
  },
  {
    id: "full-body-recovery",
    title: "Full Body Recovery",
    emoji: "🌬️",
    category: "post-workout",
    source: "system",
    durationMin: 12,
    exercises: [
      { name: "Child's Pose" },
      { name: "Cat-Cow" },
      { name: "Seated Forward Fold" },
      { name: "Figure-Four Stretch" },
      { name: "Thread the Needle" },
      { name: "Dead Hang" },
    ],
  },
];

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
  const next = SESSION_TEMPLATE_SORTS[(index + 1) % SESSION_TEMPLATE_SORTS.length];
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

