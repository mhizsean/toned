import type {
  SessionTemplate,
  SessionTemplateCategory,
  SessionTemplateExercise,
} from "../../data/sessionTemplates";
import type { DayType } from "../../types";
import type { ScheduleResponse } from "./schedule";

export type ApiTemplateCategory = SessionTemplateCategory;
export type ApiTemplateSource = "system" | "user";

export type ApiTemplateExercise = {
  id?: string | null;
  name: string;
  sets: number;
  reps: number;
  phase?: string | null;
  duration_min?: number | null;
  duration_sec?: number | null;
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

export type AddToPlanMode = "merge" | "replace";
export type PlanWeekday = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";

export type AddTemplateToPlanRequest = {
  day: PlanWeekday;
  mode?: AddToPlanMode;
  day_type?: DayType;
};

export type AddTemplateToPlanResponse = {
  schedule: ScheduleResponse;
  message: string;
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
  const durationSec =
    exercise.duration_sec ??
    (exercise.duration_min != null
      ? Math.round(exercise.duration_min * 60)
      : undefined);
  return {
    name: exercise.name,
    sets: exercise.sets,
    reps: exercise.reps,
    phase: exercise.phase ?? undefined,
    durationMin: exercise.duration_min ?? undefined,
    durationSec,
    level: exercise.level ?? undefined,
    effortLabel: exercise.effort_label ?? undefined,
    note: exercise.note ?? undefined,
  };
}

function exerciseToApi(exercise: SessionTemplateExercise): ApiTemplateExercise {
  const durationSec =
    exercise.durationSec ??
    (exercise.durationMin != null
      ? Math.round(exercise.durationMin * 60)
      : undefined);
  const durationMin =
    durationSec != null
      ? durationSec >= 60
        ? Math.round(durationSec / 60)
        : null
      : exercise.durationMin;
  return {
    name: exercise.name,
    sets: exercise.sets,
    reps: exercise.reps,
    phase: exercise.phase,
    duration_min: durationMin,
    duration_sec: durationSec,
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
