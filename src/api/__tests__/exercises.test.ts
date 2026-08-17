import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { EXERCISE_PAGE_SIZE, listAllExercises, listExercises } from "../exercises";
import type { ApiExercise, ExerciseListResponse } from "../types/exercise";

const fetchMock = jest.fn<typeof fetch>();

function exercise(id: string, name: string): ApiExercise {
  return {
    id,
    name,
    category: "chest",
    body_part: "chest",
    equipment: "body weight",
    target: "pectorals",
    media_id: null,
    muscle_group: null,
    secondary_muscles: [],
    instructions: null,
    instruction_steps: null,
    rep_label: "reps",
    exercise_type: "strength",
    tags: null,
    muscles: ["chest"],
    steps: ["Do it"],
    tips: [],
    mistakes: [],
    is_custom: false,
    source: "exercises-dataset",
    user_id: null,
    extra: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  };
}

function jsonResponse(body: ExerciseListResponse) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

describe("exercises api", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("lists a page without an auth header", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ items: [exercise("push-up", "Push-up")], total: 1 }),
    );

    const result = await listExercises({ skip: 0, limit: 50, search: "push" });

    expect(result.total).toBe(1);
    expect(result.items[0].name).toBe("Push-up");
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/exercises?");
    expect(String(url)).toContain("search=push");
    expect(String(url)).toContain("limit=50");
    expect((init?.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("pages until every catalogue row is fetched", async () => {
    const firstPage = Array.from({ length: EXERCISE_PAGE_SIZE }, (_, i) =>
      exercise(`ex-${i}`, `Exercise ${i}`),
    );
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({ items: firstPage, total: EXERCISE_PAGE_SIZE + 2 }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          items: [exercise("tail-1", "Tail 1"), exercise("tail-2", "Tail 2")],
          total: EXERCISE_PAGE_SIZE + 2,
        }),
      );

    const items = await listAllExercises();

    expect(items).toHaveLength(EXERCISE_PAGE_SIZE + 2);
    expect(items.at(-1)?.name).toBe("Tail 2");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
