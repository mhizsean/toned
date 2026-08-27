import type {
  SessionTemplate,
  SessionTemplateCategory,
  SessionTemplateExercise,
} from "../../data/sessionTemplates";

export type ApiTemplateCategory = SessionTemplateCategory;
export type ApiTemplateSource = "system" | "user";

export type ApiTemplateExercise = {
  id?: string | null;
  name: string;
  sets: number;
  reps: number;
  phase?: string | null;
  duration_min?: number | null;
  level?: number | null;
  effort_label?: string | null;
  note?: string | null;
};

export type ApiSessionTemplate = {
  id: string;
  title: string;
  emoji: string;
  description: string;
  focus: string;
  category: ApiTemplateCategory;
  source: ApiTemplateSource;
  duration_min: number;
  sort_order: number;
  exercises: ApiTemplateExercise[];
  user_id: string | null;
  origin_id: string | null;
  created_at: string;
  updated_at: string;
};

export type ApiSessionTemplateList = {
  items: ApiSessionTemplate[];
  total: number;
};

export type ApiSessionTemplateCreate = {
  title: string;
  emoji?: string;
  description?: string;
  focus: string;
  category: ApiTemplateCategory;
  duration_min: number;
  exercises: ApiTemplateExercise[];
  id?: string;
  origin_id?: string | null;
};

export type ApiSessionTemplateUpdate = {
  title?: string;
  emoji?: string;
  description?: string;
  focus?: string;
  category?: ApiTemplateCategory;
  duration_min?: number;
  exercises?: ApiTemplateExercise[];
};

export function templateFromApi(item: ApiSessionTemplate): SessionTemplate {
  return {
    id: item.origin_id || item.id,
    title: item.title,
    emoji: item.emoji,
    description: item.description,
    focus: item.focus,
    category: item.category,
    source: item.source === "user" ? "saved" : "system",
    durationMin: item.duration_min,
    exercises: item.exercises.map(exerciseFromApi),
  };
}

export function exerciseFromApi(
  exercise: ApiTemplateExercise,
): SessionTemplateExercise {
  return {
    name: exercise.name,
    sets: exercise.sets,
    reps: exercise.reps,
    phase: exercise.phase ?? undefined,
    durationMin: exercise.duration_min ?? undefined,
    level: exercise.level ?? undefined,
    effortLabel: exercise.effort_label ?? undefined,
    note: exercise.note ?? undefined,
  };
}

function exerciseToApi(exercise: SessionTemplateExercise): ApiTemplateExercise {
  return {
    name: exercise.name,
    sets: exercise.sets,
    reps: exercise.reps,
    phase: exercise.phase,
    duration_min: exercise.durationMin,
    level: exercise.level,
    effort_label: exercise.effortLabel,
    note: exercise.note,
  };
}

export function templateToCreateBody(
  template: SessionTemplate,
): ApiSessionTemplateCreate {
  return {
    title: template.title,
    emoji: template.emoji,
    description: template.description,
    focus: template.focus,
    category: template.category,
    duration_min: template.durationMin,
    exercises: template.exercises.map(exerciseToApi),
  };
}

export function templateToUpdateBody(
  template: SessionTemplate,
): ApiSessionTemplateUpdate {
  return {
    title: template.title,
    emoji: template.emoji,
    description: template.description,
    focus: template.focus,
    category: template.category,
    duration_min: template.durationMin,
    exercises: template.exercises.map(exerciseToApi),
  };
}
