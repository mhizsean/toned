export type ApiWorkoutSet = {
  weight: number;
  reps: number;
};

export type ApiSessionExercise = {
  name: string;
  sets: ApiWorkoutSet[];
};

export type WorkoutLogCreate = {
  id?: string | null;
  client_id?: string | null;
  date: string;
  elapsed_ms?: number;
  exercises: ApiSessionExercise[];
};

export type WorkoutLogUpdate = {
  date?: string;
  elapsed_ms?: number;
  exercises?: ApiSessionExercise[];
};

export type WorkoutLogRead = {
  id: string;
  user_id: string;
  client_id: string | null;
  date: string;
  elapsed_ms: number;
  exercises: ApiSessionExercise[];
  created_at: string;
  updated_at: string;
};

export type WorkoutLogListResponse = {
  items: WorkoutLogRead[];
  total: number;
};
