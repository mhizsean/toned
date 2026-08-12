import { isTrainingGoalId } from "./onboarding";
import { TrainingGoalId } from "../constants/onboarding";

export function getAvatarInitial(name: string, email = ""): string {
  const fromName = name.trim().charAt(0);
  if (fromName) return fromName.toUpperCase();
  const fromEmail = email.trim().charAt(0);
  return fromEmail ? fromEmail.toUpperCase() : "?";
}

export function displayNameFromEmail(email: string): string {
  const local = email.trim().split("@")[0] ?? "";
  if (!local) return "Athlete";
  return local.charAt(0).toUpperCase() + local.slice(1);
}

export function parseGoalsParam(value: string | undefined): TrainingGoalId[] {
  if (!value?.trim()) return [];
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(isTrainingGoalId);
}

export function paramValue(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}
