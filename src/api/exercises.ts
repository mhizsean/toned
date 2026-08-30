import { apiRequest } from "./client";
import type {
  ApiExercise,
  ExerciseCreateRequest,
  ExerciseFocusesResponse,
  ExerciseListResponse,
  ExerciseUpdateRequest,
  ListExercisesParams,
} from "./types/exercise";

export const EXERCISE_PAGE_SIZE = 500;

function toQuery(params: ListExercisesParams = {}): string {
  const search = new URLSearchParams();
  if (params.search) search.set("search", params.search);
  if (params.category) search.set("category", params.category);
  if (params.body_part) search.set("body_part", params.body_part);
  if (params.skip != null) search.set("skip", String(params.skip));
  if (params.limit != null) search.set("limit", String(params.limit));

  const focuses = Array.isArray(params.focus)
    ? params.focus
    : params.focus
      ? [params.focus]
      : [];
  for (const focus of focuses) {
    search.append("focus", focus);
  }

  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export async function listExercises(
  params: ListExercisesParams = {},
  options: { auth?: boolean } = {},
): Promise<ExerciseListResponse> {
  return apiRequest<ExerciseListResponse>(`/exercises${toQuery(params)}`, {
    auth: options.auth ?? false,
  });
}

/** App focus labels → dataset body_part mapping from the backend. */
export async function listExerciseFocuses(): Promise<ExerciseFocusesResponse> {
  return apiRequest<ExerciseFocusesResponse>("/exercises/focuses", {
    auth: false,
  });
}

export async function getExercise(exerciseId: string): Promise<ApiExercise> {
  return apiRequest<ApiExercise>(`/exercises/${encodeURIComponent(exerciseId)}`, {
    auth: false,
  });
}

export async function createCustomExercise(
  body: ExerciseCreateRequest,
): Promise<ApiExercise> {
  return apiRequest<ApiExercise>("/exercises", {
    method: "POST",
    body,
  });
}

export async function updateCustomExercise(
  exerciseId: string,
  body: ExerciseUpdateRequest,
): Promise<ApiExercise> {
  return apiRequest<ApiExercise>(
    `/exercises/${encodeURIComponent(exerciseId)}`,
    {
      method: "PATCH",
      body,
    },
  );
}

export async function deleteCustomExercise(exerciseId: string): Promise<void> {
  await apiRequest<null>(
    `/exercises/${encodeURIComponent(exerciseId)}`,
    { method: "DELETE" },
  );
}

export async function listCustomExercises(): Promise<ApiExercise[]> {
  const items: ApiExercise[] = [];
  let skip = 0;
  let total = Number.POSITIVE_INFINITY;

  while (skip < total) {
    const page = await listExercises(
      { skip, limit: EXERCISE_PAGE_SIZE },
      { auth: true },
    );
    total = page.total;
    if (page.items.length === 0) break;
    items.push(...page.items.filter((item) => item.is_custom));
    skip += page.items.length;
  }

  return items;
}

export async function listAllExercises(): Promise<ApiExercise[]> {
  const items: ApiExercise[] = [];
  let skip = 0;
  let total = Number.POSITIVE_INFINITY;

  while (items.length < total) {
    const page = await listExercises(
      {
        skip,
        limit: EXERCISE_PAGE_SIZE,
      },
      { auth: true },
    );
    total = page.total;
    if (page.items.length === 0) break;
    items.push(...page.items);
    skip += page.items.length;
  }

  return items;
}
