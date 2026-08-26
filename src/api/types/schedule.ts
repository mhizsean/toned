import type { DayType } from "../../types";

export type ApiScheduledExercise = {
  id: string | null;
  name: string;
};

export type ApiDaySchedule = {
  type: DayType;
  focuses: string[];
  exercises: ApiScheduledExercise[];
};

export type ScheduleResponse = {
  schedule: Record<string, ApiDaySchedule>;
  updated_at: string | null;
};

export type ScheduleReplaceRequest = {
  schedule: Record<string, ApiDaySchedule>;
};
