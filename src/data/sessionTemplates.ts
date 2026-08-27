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
