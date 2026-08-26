import type { ExerciseCategory, RepLabel } from "../data/exerciseTypes";

export type CustomExercise = {
  /** Server id after create; null while the exercise exists only on-device. */
  id: string | null;
  name: string;
  category: ExerciseCategory;
  equipment: string;
  repLabel: RepLabel;
  /** Optional description shown in the info sheet and in session. */
  notes?: string;
};

export type CustomExerciseInput = {
  name: string;
  category: ExerciseCategory;
  equipment?: string;
  repLabel: RepLabel;
  notes?: string;
};
