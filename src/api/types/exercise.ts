export type ApiExercise = {
  id: string;
  name: string;
  category: string;
  body_part: string | null;
  equipment: string;
  target: string | null;
  media_id: string | null;
  muscle_group: string | null;
  secondary_muscles: string[] | null;
  instructions: Record<string, unknown> | null;
  instruction_steps: Record<string, unknown> | null;
  rep_label: string;
  exercise_type: string | null;
  tags: string[] | null;
  muscles: string[];
  steps: string[];
  tips: string[];
  mistakes: string[];
  is_custom: boolean;
  source: string;
  user_id: string | null;
  extra: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
};

export type ExerciseListResponse = {
  items: ApiExercise[];
  total: number;
};

export type ListExercisesParams = {
  search?: string;
  category?: string;
  body_part?: string;
  focus?: string | string[];
  skip?: number;
  limit?: number;
};

export type ExerciseCreateRequest = {
  name: string;
  category: string;
  body_part?: string | null;
  equipment: string;
  target?: string | null;
  rep_label?: string;
  exercise_type?: string | null;
  tags?: string[] | null;
  muscles?: string[];
  steps?: string[];
  tips?: string[];
  mistakes?: string[];
};

export type ExerciseUpdateRequest = Partial<ExerciseCreateRequest>;
