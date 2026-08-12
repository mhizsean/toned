import {
  ExperienceLevelId,
  TrainingGoalId,
  WorkoutFrequencyId,
} from "../constants/onboarding";

export type UserProfile = {
  name: string;
  email: string;
  age: string;
  goals: TrainingGoalId[];
  frequency: WorkoutFrequencyId | null;
  experience: ExperienceLevelId | null;
  limitations: string;
};

export const EMPTY_PROFILE: UserProfile = {
  name: "",
  email: "",
  age: "",
  goals: [],
  frequency: null,
  experience: null,
  limitations: "",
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
