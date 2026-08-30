import {
  ExperienceLevelId,
  GenderId,
  SessionLengthId,
  TrainingGoalId,
  TrainLocationId,
  WorkoutFrequencyId,
} from "../constants/onboarding";

export type HeightUnit = "cm" | "ft";
export type WeightUnit = "kg" | "lbs";

export type UserProfile = {
  id: string | null;
  name: string;
  username: string;
  email: string;
  age: string;
  gender: GenderId | null;
  goals: TrainingGoalId[];
  frequency: WorkoutFrequencyId | null;
  experience: ExperienceLevelId | null;
  sessionLength: SessionLengthId | null;
  limitations: string;
  height: string;
  heightUnit: HeightUnit;
  weight: string;
  weightUnit: WeightUnit;
  bodyGoal: string;
  bodyGoalDate: string;
  trainLocation: TrainLocationId | null;
  favouriteExercises: string[];
  avatarId: string | null;
};

export const EMPTY_PROFILE: UserProfile = {
  id: null,
  name: "",
  username: "",
  email: "",
  age: "",
  gender: null,
  goals: [],
  frequency: null,
  experience: null,
  sessionLength: null,
  limitations: "",
  height: "",
  heightUnit: "cm",
  weight: "",
  weightUnit: "kg",
  bodyGoal: "",
  bodyGoalDate: "",
  trainLocation: null,
  favouriteExercises: [],
  avatarId: null,
};

export type SignInInput = {
  email: string;
  name?: string;
  username?: string;
  id?: string | null;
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
