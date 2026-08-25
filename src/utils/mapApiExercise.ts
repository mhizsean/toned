import type { ApiExercise } from "../api/types/exercise";
import type { ExerciseInfo } from "../data/exerciseCatalogue";
import type {
  ExerciseCategory,
  ExerciseType,
  RepLabel,
} from "../data/exerciseTypes";
import {
  extraString,
  resolveExerciseMediaUrl,
} from "../constants/exerciseMedia";

export { formatExerciseDisplayName } from "./formatExerciseDisplayName";

const BODY_PART_TO_FOCUS: Record<string, ExerciseCategory> = {
  "upper legs": "Glutes & Legs",
  "lower legs": "Glutes & Legs",
  chest: "Upper Body",
  back: "Upper Body",
  shoulders: "Upper Body",
  "upper arms": "Upper Body",
  "lower arms": "Upper Body",
  waist: "Core & Posture",
  neck: "Core & Posture",
  cardio: "Active Recovery",
};

const REP_LABELS = new Set<RepLabel>([
  "reps",
  "per leg",
  "per arm",
  "per side",
  "seconds",
]);

const EXERCISE_TYPES = new Set<ExerciseType>([
  "strength",
  "cardio",
  "mobility",
  "stretch",
]);

export function titleCaseLabel(value: string): string {
  return value
    .trim()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export function mapBodyPartToCategory(
  bodyPart: string | null | undefined,
  name: string,
): ExerciseCategory {
  if (name.toLowerCase().includes("stretch")) return "Active Recovery";
  const key = (bodyPart ?? "").trim().toLowerCase();
  return BODY_PART_TO_FOCUS[key] ?? "Full Body";
}

function asRepLabel(value: string | null | undefined): RepLabel {
  const normalized = (value ?? "reps").trim().toLowerCase() as RepLabel;
  return REP_LABELS.has(normalized) ? normalized : "reps";
}

function asExerciseType(
  value: string | null | undefined,
): ExerciseType | undefined {
  if (!value) return undefined;
  const normalized = value.trim().toLowerCase() as ExerciseType;
  return EXERCISE_TYPES.has(normalized) ? normalized : undefined;
}

export function mapApiExercise(item: ApiExercise): ExerciseInfo {
  const bodyPart = item.body_part?.trim() || item.category;
  const extra = item.extra;
  return {
    id: item.id,
    name: item.name,
    category: mapBodyPartToCategory(bodyPart, item.name),
    bodyPart: bodyPart ? titleCaseLabel(bodyPart) : undefined,
    equipment: titleCaseLabel(item.equipment || "Bodyweight"),
    repLabel: asRepLabel(item.rep_label),
    exerciseType: asExerciseType(item.exercise_type),
    tags: item.tags ?? undefined,
    muscles: (item.muscles ?? []).map(titleCaseLabel),
    steps: item.steps ?? [],
    tips: item.tips ?? [],
    mistakes: item.mistakes ?? [],
    isCustom: item.is_custom,
    imageUrl: resolveExerciseMediaUrl(
      extraString(extra, "image_url", "image"),
    ),
    gifUrl: resolveExerciseMediaUrl(
      extraString(extra, "gif_url", "gifUrl"),
    ),
    attribution: extraString(extra, "attribution"),
  };
}
