import { isTrainingGoalId } from "./onboarding";
import { TrainingGoalId } from "../constants/onboarding";
import { UserProfile } from "../types/profile";

export function getAvatarInitial(name: string, fallback = ""): string {
  const fromName = name.trim().charAt(0);
  if (fromName) return fromName.toUpperCase();
  const fromFallback = fallback.trim().replace(/^@+/, "").charAt(0);
  return fromFallback ? fromFallback.toUpperCase() : "?";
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

export function cloneProfile(profile: UserProfile): UserProfile {
  return {
    ...profile,
    goals: [...profile.goals],
    favouriteExercises: [...(profile.favouriteExercises ?? [])],
  };
}

export function profilesEqual(a: UserProfile, b: UserProfile): boolean {
  const aFavourites = a.favouriteExercises ?? [];
  const bFavourites = b.favouriteExercises ?? [];
  return (
    a.name === b.name &&
    a.username === b.username &&
    a.email === b.email &&
    a.age === b.age &&
    a.gender === b.gender &&
    a.frequency === b.frequency &&
    a.experience === b.experience &&
    a.sessionLength === b.sessionLength &&
    a.limitations === b.limitations &&
    a.height === b.height &&
    a.heightUnit === b.heightUnit &&
    a.weight === b.weight &&
    a.weightUnit === b.weightUnit &&
    a.bodyGoal === b.bodyGoal &&
    a.bodyGoalDate === b.bodyGoalDate &&
    a.trainLocation === b.trainLocation &&
    a.goals.length === b.goals.length &&
    a.goals.every((goal, index) => goal === b.goals[index]) &&
    aFavourites.length === bFavourites.length &&
    aFavourites.every((name, index) => name === bFavourites[index]) &&
    a.avatarId === b.avatarId
  );
}
