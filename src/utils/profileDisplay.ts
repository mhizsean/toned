import {
  EXPERIENCE_LEVELS,
  GENDER_OPTIONS,
  SESSION_LENGTHS,
  TRAINING_GOALS,
  TRAIN_LOCATIONS,
  WORKOUT_FREQUENCIES,
} from "../constants/onboarding";
import { UserProfile } from "../types/profile";
import { formatImperialHeight } from "./metrics";

export type ProfileViewRow = {
  label: string;
  value: string;
};

const EMPTY_VALUE = "—";

const FREQUENCY_DISPLAY: Record<string, string> = {
  "1-2x": "1-2 days / week",
  "3-4x": "3-4 days / week",
  "5-6x": "5-6 days / week",
  daily: "Daily",
};

const TRAIN_LOCATION_DISPLAY: Record<string, string> = {
  commercial: "Commercial Gym",
  home: "Home Gym",
  both: "Both",
};

function orEmpty(value: string | null | undefined): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : EMPTY_VALUE;
}

export function formatProfileDemographics(profile: UserProfile): string | null {
  const parts: string[] = [];
  const age = (profile.age ?? "").trim();
  if (age) parts.push(age);
  if (profile.gender) {
    const gender = GENDER_OPTIONS.find((option) => option.id === profile.gender);
    if (gender && gender.id !== "prefer-not") {
      parts.push(gender.label);
    }
  }
  if (parts.length > 0) return parts.join(" · ");
  const email = (profile.email ?? "").trim();
  return email || null;
}

export function formatPrimaryGoals(profile: UserProfile): string {
  const goals = Array.isArray(profile.goals) ? profile.goals : [];
  if (goals.length === 0) return EMPTY_VALUE;
  const labels = goals
    .map((id) => {
      const goal = TRAINING_GOALS.find((item) => item.id === id);
      return goal ? `${goal.emoji} ${goal.label}` : null;
    })
    .filter(Boolean);
  return labels.length > 0 ? labels.join(", ") : EMPTY_VALUE;
}

export function formatExperience(profile: UserProfile): string {
  if (!profile.experience) return EMPTY_VALUE;
  return (
    EXPERIENCE_LEVELS.find((item) => item.id === profile.experience)?.label ??
    EMPTY_VALUE
  );
}

export function formatFrequency(profile: UserProfile): string {
  if (!profile.frequency) return EMPTY_VALUE;
  return (
    FREQUENCY_DISPLAY[profile.frequency] ??
    WORKOUT_FREQUENCIES.find((item) => item.id === profile.frequency)?.label ??
    EMPTY_VALUE
  );
}

export function formatSessionLength(profile: UserProfile): string {
  if (!profile.sessionLength) return EMPTY_VALUE;
  if (profile.sessionLength === "90") return "90 min+";
  return (
    SESSION_LENGTHS.find((item) => item.id === profile.sessionLength)?.label ??
    EMPTY_VALUE
  );
}

export function formatHeight(profile: UserProfile): string {
  const height = (profile.height ?? "").trim();
  if (!height) return EMPTY_VALUE;
  if ((profile.heightUnit || "cm") === "ft") {
    if (height.includes("'")) return height;
    const asDecimalFeet = Number(height);
    if (Number.isFinite(asDecimalFeet)) {
      return formatImperialHeight(asDecimalFeet * 12);
    }
    return height;
  }
  return `${height} cm`;
}

export function formatWeight(profile: UserProfile): string {
  const weight = (profile.weight ?? "").trim();
  if (!weight) return EMPTY_VALUE;
  return `${weight} ${profile.weightUnit || "kg"}`;
}

export function formatBodyGoal(profile: UserProfile): string {
  const goal = (profile.bodyGoal ?? "").trim();
  const date = (profile.bodyGoalDate ?? "").trim();
  if (!goal && !date) return EMPTY_VALUE;
  if (goal && date) return `${goal} by ${date}`;
  return goal || date;
}

export function formatTrainLocation(profile: UserProfile): string {
  if (!profile.trainLocation) return EMPTY_VALUE;
  const option = TRAIN_LOCATIONS.find(
    (item) => item.id === profile.trainLocation,
  );
  if (!option) return EMPTY_VALUE;
  const label = TRAIN_LOCATION_DISPLAY[option.id] ?? option.label;
  return `${option.emoji} ${label}`;
}

export function buildGoalsRows(profile: UserProfile): ProfileViewRow[] {
  return [
    { label: "Primary goal", value: formatPrimaryGoals(profile) },
    { label: "Experience", value: formatExperience(profile) },
    { label: "Frequency", value: formatFrequency(profile) },
    { label: "Session length", value: formatSessionLength(profile) },
  ];
}

export function buildBodyMetricsRows(profile: UserProfile): ProfileViewRow[] {
  return [
    { label: "Height", value: formatHeight(profile) },
    { label: "Weight", value: formatWeight(profile) },
    { label: "Body goal", value: formatBodyGoal(profile) },
  ];
}

export function buildTrainingPrefsRows(profile: UserProfile): ProfileViewRow[] {
  return [{ label: "Trains at", value: formatTrainLocation(profile) }];
}

export { EMPTY_VALUE, orEmpty };
