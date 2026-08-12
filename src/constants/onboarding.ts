export const TRAINING_GOALS = [
  { id: "build-muscle", label: "Build Muscle", emoji: "💪" },
  { id: "lose-weight", label: "Lose Weight", emoji: "🔥" },
  { id: "tone-up", label: "Tone Up", emoji: "🎯" },
  { id: "general-fitness", label: "General Fitness", emoji: "❤️" },
] as const;

export type TrainingGoalId = (typeof TRAINING_GOALS)[number]["id"];

export const WORKOUT_FREQUENCIES = [
  { id: "1-2x", label: "1-2x" },
  { id: "3-4x", label: "3-4x" },
  { id: "5-6x", label: "5-6x" },
  { id: "daily", label: "Daily" },
] as const;

export type WorkoutFrequencyId = (typeof WORKOUT_FREQUENCIES)[number]["id"];

export const EXPERIENCE_LEVELS = [
  { id: "beginner", label: "Beginner" },
  { id: "intermediate", label: "Intermediate" },
  { id: "advanced", label: "Advanced" },
] as const;

export type ExperienceLevelId = (typeof EXPERIENCE_LEVELS)[number]["id"];

export const TRAIN_LOCATIONS = [
  { id: "commercial", label: "Commercial", emoji: "🏋️" },
  { id: "home", label: "Home Gym", emoji: "🏠" },
  { id: "both", label: "Both", emoji: "🌍" },
] as const;

export type TrainLocationId = (typeof TRAIN_LOCATIONS)[number]["id"];

export const GENDER_OPTIONS = [
  { id: "male", label: "Male" },
  { id: "female", label: "Female" },
  { id: "non-binary", label: "Non-binary" },
  { id: "prefer-not", label: "Prefer not to say" },
] as const;

export type GenderId = (typeof GENDER_OPTIONS)[number]["id"];

export const SESSION_LENGTHS = [
  { id: "30", label: "30 min" },
  { id: "45", label: "45 min" },
  { id: "60", label: "60 min" },
  { id: "90-plus", label: "90 min+" },
] as const;

export type SessionLengthId = (typeof SESSION_LENGTHS)[number]["id"];

export const LIMITATIONS_MAX_LENGTH = 300;
