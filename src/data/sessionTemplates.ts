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
  durationSec?: number;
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

const QUICK_START_CATEGORIES: SessionTemplateCategory[] = [
  "pre-workout",
  "cardio",
  "post-workout",
];

const QUICK_START_FEATURED_IDS: Partial<Record<SessionTemplateCategory, string>> =
  {
    "pre-workout": "core-activation",
  };

/** One featured template per category for Home Quick Start. */
export function pickQuickStartTemplates(
  templates: SessionTemplate[],
): SessionTemplate[] {
  const cards: SessionTemplate[] = [];
  for (const category of QUICK_START_CATEGORIES) {
    const inCategory = templates.filter(
      (template) => template.category === category,
    );
    const featuredId = QUICK_START_FEATURED_IDS[category];
    const featured =
      (featuredId
        ? inCategory.find((template) => template.id === featuredId)
        : undefined) ??
      inCategory.find((template) => template.source === "saved") ??
      inCategory[0];
    if (featured) cards.push(featured);
  }
  return cards;
}

export const CARDIO_PHASES = [
  "Warmup",
  "Work",
  "Steady",
  "Climb",
  "Intervals",
  "Rest",
  "Cool down",
] as const;

export const CARDIO_EFFORT_LABELS = ["Level", "Speed", "Incline"] as const;

export function cardioBlockSeconds(exercise: SessionTemplateExercise): number {
  if (exercise.durationSec != null && exercise.durationSec > 0) {
    return Math.round(exercise.durationSec);
  }
  if (exercise.durationMin != null && exercise.durationMin > 0) {
    return Math.round(exercise.durationMin * 60);
  }
  return 0;
}

export function cardioProtocolSeconds(
  exercises: SessionTemplateExercise[],
): number {
  return exercises.reduce(
    (total, exercise) => total + cardioBlockSeconds(exercise),
    0,
  );
}

export function cardioProtocolDuration(
  exercises: SessionTemplateExercise[],
): number {
  return Math.max(1, Math.round(cardioProtocolSeconds(exercises) / 60));
}

export function splitCardioClock(totalSeconds: number): {
  minutes: number;
  seconds: number;
} {
  const safe = Math.max(0, Math.round(totalSeconds));
  return { minutes: Math.floor(safe / 60), seconds: safe % 60 };
}

export function formatCardioClock(totalSeconds: number): string {
  const { minutes, seconds } = splitCardioClock(totalSeconds);
  if (minutes === 0) return `${seconds}s`;
  if (seconds === 0) return `${minutes} min`;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function formatCardioLevel(level: number): string {
  const rounded = Math.round(level * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function hasCardioBlocks(template: SessionTemplate): boolean {
  return (
    template.exercises.length > 0 &&
    template.exercises.every(
      (exercise) =>
        exercise.durationMin != null || exercise.durationSec != null,
    )
  );
}

export function isCardioTemplate(template: SessionTemplate): boolean {
  return template.category === "cardio" || hasCardioBlocks(template);
}

export function createCardioBlock(
  base: Partial<SessionTemplateExercise> = {},
): SessionTemplateExercise {
  const durationSec = Math.max(
    1,
    base.durationSec ??
      Math.round((base.durationMin ?? 3) * 60),
  );
  const durationMin = durationSec / 60;
  return {
    name: base.name?.trim() || "Cardio",
    phase: base.phase ?? "Work",
    durationMin,
    durationSec,
    level: base.level ?? 4,
    effortLabel: base.effortLabel ?? "Level",
    note: base.note,
    sets: 1,
    reps: Math.max(1, Math.min(500, durationSec)),
  };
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
  const time = hasCardioBlocks(template)
    ? formatCardioClock(cardioProtocolSeconds(template.exercises))
    : `${template.durationMin} min`;
  return `${time} · ${noun}`;
}

export function formatSessionTemplateSetReps(
  exercise: SessionTemplateExercise,
): string {
  const seconds = cardioBlockSeconds(exercise);
  if (seconds > 0 && exercise.level != null) {
    const label = exercise.effortLabel ?? "Level";
    return `${formatCardioClock(seconds)} · ${label} ${formatCardioLevel(exercise.level)}`;
  }
  if (seconds > 0) {
    return formatCardioClock(seconds);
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
