import { Session, WorkoutSet } from "../types";
import { RepLabel } from "../data/exerciseTypes";
import { resolveExerciseName } from "./exerciseCatalogue";
import { formatSet } from "./formatWorkout";
import { formatDuration } from "./formatDuration";

/** Most recent logged set for an exercise from finished sessions (newest first). */
export function getLastExerciseSet(
  sessions: Session[],
  exerciseName: string,
): WorkoutSet | null {
  const resolved = resolveExerciseName(exerciseName);
  for (const session of sessions) {
    const exercise = session.exercises.find(
      (ex) => resolveExerciseName(ex.name) === resolved,
    );
    if (exercise && exercise.sets.length > 0) {
      return exercise.sets[exercise.sets.length - 1];
    }
  }
  return null;
}

/** Display line for the last-session hint, e.g. "12kg × 10" or "45s". */
export function formatLastSessionSet(
  set: WorkoutSet,
  timed: boolean,
  repLabel?: RepLabel,
): string {
  if (timed) {
    return formatDuration(set.reps);
  }
  const line = formatSet(set.weight, set.reps, repLabel);
  if (repLabel && repLabel !== "reps" && repLabel !== "seconds") {
    return line;
  }
  if (repLabel === "seconds") {
    return formatDuration(set.reps);
  }
  // Match design: "12kg × 10 reps"
  if (set.weight > 0) {
    return `${set.weight}kg × ${set.reps} reps`;
  }
  return `${set.reps} reps`;
}
