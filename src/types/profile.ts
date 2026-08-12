import {
  ExperienceLevelId,
  TrainingGoalId,
  TrainLocationId,
  WorkoutFrequencyId,
} from "../constants/onboarding";

export type HeightUnit = "cm" | "ft";
export type WeightUnit = "kg" | "lbs";

export type UserProfile = {
  name: string;
  email: string;
  age: string;
  goals: TrainingGoalId[];
  frequency: WorkoutFrequencyId | null;
  experience: ExperienceLevelId | null;
  limitations: string;
  height: string;
  heightUnit: HeightUnit;
  weight: string;
  weightUnit: WeightUnit;
  bodyGoal: string;
  bodyGoalDate: string;
  trainLocation: TrainLocationId | null;
  favouriteExercises: string[];
};

export const EMPTY_PROFILE: UserProfile = {
  name: "",
  email: "",
  age: "",
  goals: [],
  frequency: null,
  experience: null,
  limitations: "",
  height: "",
  heightUnit: "cm",
  weight: "",
  weightUnit: "kg",
  bodyGoal: "",
  bodyGoalDate: "",
  trainLocation: null,
  favouriteExercises: [],
};

export type SignInInput = {
  email: string;
  name?: string;
};

export type CompleteOnboardingInput = {
  email: string;
  name: string;
  age?: string;
  goals: TrainingGoalId[];
  frequency?: WorkoutFrequencyId | null;
  experience?: ExperienceLevelId | null;
  limitations?: string;
};
