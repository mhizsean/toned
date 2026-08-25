import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  EXERCISE_PAGE_SIZE,
  createCustomExercise,
  deleteCustomExercise,
  getExercise,
  listAllExercises,
  listCustomExercises,
  listExerciseFocuses,
  listExercises,
  updateCustomExercise,
} from "../exercises";
import { clearAuthTokens, setAuthTokens } from "../tokenStorage";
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
  beforeEach(async () => {
    await AsyncStorage.clear();
    await clearAuthTokens();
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

  it("fetches focus → body_part mappings", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          focuses: ["Upper Body", "Glutes & Legs"],
          mapping: {
            "Upper Body": {
              body_parts: ["chest", "back"],
              match_stretch_names: false,
            },
            "Glutes & Legs": {
              body_parts: ["upper legs"],
              match_stretch_names: false,
            },
          },
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    const result = await listExerciseFocuses();
    expect(result.focuses).toContain("Upper Body");
    expect(result.mapping["Upper Body"].body_parts).toContain("chest");
    expect(String(fetchMock.mock.calls[0][0])).toContain("/exercises/focuses");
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

  it("loads a single exercise by id", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify(exercise("0662", "push-up")), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await getExercise("0662");

    expect(result.id).toBe("0662");
    const [url] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/exercises/0662");
  });

  it("creates a custom exercise with auth", async () => {
    await setAuthTokens({ accessToken: "test-token" });
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          ...exercise("custom-1", "My Move"),
          is_custom: true,
          user_id: "user-1",
        }),
        {
          status: 201,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    const result = await createCustomExercise({
      name: "My Move",
      category: "Upper Body",
      equipment: "Custom",
      rep_label: "reps",
      muscles: [],
      steps: [],
    });

    expect(result.is_custom).toBe(true);
    const [, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe("POST");
    expect((init?.headers as Record<string, string>).Authorization).toMatch(
      /^Bearer /,
    );
  });

  it("updates and deletes custom exercises", async () => {
    await setAuthTokens({ accessToken: "test-token" });
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ...exercise("custom-1", "Renamed Move"),
            is_custom: true,
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          },
        ),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const updated = await updateCustomExercise("custom-1", { name: "Renamed Move" });
    expect(updated.name).toBe("Renamed Move");

    await deleteCustomExercise("custom-1");
    expect(fetchMock.mock.calls[1][1]?.method).toBe("DELETE");
  });

  it("lists only custom exercises for the signed-in user", async () => {
    await setAuthTokens({ accessToken: "test-token" });
    fetchMock.mockResolvedValue(
      jsonResponse({
        items: [
          exercise("0001", "Built-in"),
          { ...exercise("custom-1", "Custom Move"), is_custom: true },
        ],
        total: 2,
      }),
    );

    const items = await listCustomExercises();

    expect(items).toHaveLength(1);
    expect(items[0].name).toBe("Custom Move");
    const [, init] = fetchMock.mock.calls[0];
    expect((init?.headers as Record<string, string>).Authorization).toMatch(
      /^Bearer /,
    );
  });
});
