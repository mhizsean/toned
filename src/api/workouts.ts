import { apiRequest } from "./client";
import type {
  WorkoutLogCreate,
  WorkoutLogListResponse,
  WorkoutLogRead,
  WorkoutLogUpdate,
} from "./types/workouts";

export const WORKOUT_PAGE_SIZE = 200;

export async function listWorkouts(params?: {
  skip?: number;
  limit?: number;
}): Promise<WorkoutLogListResponse> {
  const search = new URLSearchParams();
  if (params?.skip != null) search.set("skip", String(params.skip));
  if (params?.limit != null) search.set("limit", String(params.limit));
  const qs = search.toString();
  return apiRequest<WorkoutLogListResponse>(
    `/workouts${qs ? `?${qs}` : ""}`,
  );
}

export async function listAllWorkouts(): Promise<WorkoutLogRead[]> {
  const items: WorkoutLogRead[] = [];
  let skip = 0;
  while (true) {
    const page = await listWorkouts({ skip, limit: WORKOUT_PAGE_SIZE });
    items.push(...page.items);
    if (page.items.length < WORKOUT_PAGE_SIZE || items.length >= page.total) {
      return items;
    }
    skip += WORKOUT_PAGE_SIZE;
  }
}

export async function getWorkout(workoutId: string): Promise<WorkoutLogRead> {
  return apiRequest<WorkoutLogRead>(
    `/workouts/${encodeURIComponent(workoutId)}`,
  );
}

export async function createWorkout(
  body: WorkoutLogCreate,
): Promise<WorkoutLogRead> {
  return apiRequest<WorkoutLogRead>("/workouts", {
    method: "POST",
    body,
  });
}

export async function updateWorkout(
  workoutId: string,
  body: WorkoutLogUpdate,
): Promise<WorkoutLogRead> {
  return apiRequest<WorkoutLogRead>(
    `/workouts/${encodeURIComponent(workoutId)}`,
    { method: "PATCH", body },
  );
}

export async function deleteWorkout(workoutId: string): Promise<void> {
  await apiRequest<null>(`/workouts/${encodeURIComponent(workoutId)}`, {
    method: "DELETE",
  });
}
