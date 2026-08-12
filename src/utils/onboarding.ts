import { TRAINING_GOALS, TrainingGoalId } from "../constants/onboarding";

export function sanitizeAge(value: string): string {
  return value.replace(/\D/g, "").slice(0, 3);
}

export function toggleTrainingGoal(
  selected: TrainingGoalId[],
  id: TrainingGoalId,
): TrainingGoalId[] {
  if (selected.includes(id)) {
    return selected.filter((goal) => goal !== id);
  }
  return [...selected, id];
}

export function canSubmitGetToKnowYou(
  name: string,
  goalIds: TrainingGoalId[],
): boolean {
  return name.trim().length > 0 && goalIds.length > 0;
}

export function isTrainingGoalId(value: string): value is TrainingGoalId {
  return TRAINING_GOALS.some((goal) => goal.id === value);
}
