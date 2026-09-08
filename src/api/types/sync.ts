import type { ExerciseCreateRequest, ApiExercise } from "./exercise";
import type { LibraryItem, LibraryResponse } from "./library";
import type { ApiDaySchedule, ScheduleResponse } from "./schedule";
import type { ApiSessionTemplate, ApiSessionTemplateCreate } from "./templates";
import type { WorkoutLogCreate, WorkoutLogRead } from "./workouts";
import type { PreferencesResponse } from "../preferences";

export type MergeStrategy = "prefer_local" | "prefer_cloud" | "union";

export type SyncPreferencesSnapshot = {
  weight_unit: "kg" | "lb";
  notify_buddy_completed?: boolean | null;
  notify_buddy_started?: boolean | null;
  notify_buddy_nudge?: boolean | null;
  notify_buddy_eod?: boolean | null;
  notify_buddy_reacted?: boolean | null;
  notifications_enabled?: boolean | null;
  signup_nudge_last_shown_at?: string | null;
  signup_nudge_dismissed_at?: string | null;
};

export type SyncCustomExercise = ExerciseCreateRequest & {
  id?: string | null;
};

export type SyncPushRequest = {
  workouts?: WorkoutLogCreate[];
  schedule?: Record<string, ApiDaySchedule> | null;
  library?: LibraryItem[] | null;
  preferences?: SyncPreferencesSnapshot | null;
  custom_exercises?: SyncCustomExercise[];
  templates?: ApiSessionTemplateCreate[];
};

export type SyncPushResponse = {
  workouts: WorkoutLogRead[];
  schedule: ScheduleResponse | null;
  library: LibraryResponse | null;
  preferences: PreferencesResponse | null;
  custom_exercises: ApiExercise[];
  templates: ApiSessionTemplate[];
  server_time: string;
};

export type SyncPullResponse = {
  workouts: WorkoutLogRead[];
  schedule: ScheduleResponse;
  library: LibraryResponse;
  preferences: PreferencesResponse;
  custom_exercises: ApiExercise[];
  templates: ApiSessionTemplate[];
  server_time: string;
};

export type SyncMergeRequest = {
  local: SyncPushRequest;
  strategy?: MergeStrategy;
};

export type SyncMergeResponse = SyncPullResponse & {
  strategy: MergeStrategy;
  notes: string[];
};
