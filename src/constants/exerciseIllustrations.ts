import { ExerciseCategory } from "../data/exerciseTypes";
import { findExercise } from "../utils/exerciseCatalogue";

/**
 * Stable illustration IDs for local UI + future backend sync.
 * Backend can store `illustrationKey` on an exercise to override category default.
 */
export const EXERCISE_ILLUSTRATION_KEYS = [
  "glutes_legs",
  "upper_body",
  "core_posture",
  "full_body",
  "active_recovery",
] as const;

export type ExerciseIllustrationKey =
  (typeof EXERCISE_ILLUSTRATION_KEYS)[number];

export const CATEGORY_TO_ILLUSTRATION: Record<
  ExerciseCategory,
  ExerciseIllustrationKey
> = {
  "Glutes & Legs": "glutes_legs",
  "Upper Body": "upper_body",
  "Core & Posture": "core_posture",
  "Full Body": "full_body",
  "Active Recovery": "active_recovery",
};

export const ILLUSTRATION_LABELS: Record<ExerciseIllustrationKey, string> = {
  glutes_legs: "GLUTES & LEGS",
  upper_body: "UPPER BODY",
  core_posture: "CORE & POSTURE",
  full_body: "FULL BODY",
  active_recovery: "ACTIVE RECOVERY",
};

export function getIllustrationKeyForCategory(
  category: ExerciseCategory | null | undefined,
): ExerciseIllustrationKey {
  if (!category) return "full_body";
  return CATEGORY_TO_ILLUSTRATION[category] ?? "full_body";
}

/** Resolve illustration for an exercise name (catalogue category → key). */
export function getIllustrationKeyForExercise(
  exerciseName: string,
  /** Optional future backend override */
  overrideKey?: ExerciseIllustrationKey | null,
): ExerciseIllustrationKey {
  if (overrideKey && EXERCISE_ILLUSTRATION_KEYS.includes(overrideKey)) {
    return overrideKey;
  }
  const info = findExercise(exerciseName);
  return getIllustrationKeyForCategory(info?.category);
}
