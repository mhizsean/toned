import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  WORKOUT_PAGE_SIZE,
  createWorkout,
  deleteWorkout,
  getWorkout,
  listAllWorkouts,
  listWorkouts,
  updateWorkout,
} from "../workouts";
import { clearAuthTokens, setAuthTokens } from "../tokenStorage";
import type { WorkoutLogListResponse, WorkoutLogRead } from "../types/workouts";

const fetchMock = jest.fn<typeof fetch>();

function workoutLog(id: string, elapsedMs = 12_000): WorkoutLogRead {
  return {
    id,
    user_id: "user-1",
    client_id: id,
    date: "2026-09-08T12:00:00.000Z",
    elapsed_ms: elapsedMs,
    exercises: [{ name: "Squat", sets: [{ weight: 60, reps: 8 }] }],
    created_at: "2026-09-08T12:00:00.000Z",
    updated_at: "2026-09-08T12:00:00.000Z",
  };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("workouts api", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await clearAuthTokens();
    await setAuthTokens({ accessToken: "test-token" });
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("lists workouts with auth", async () => {
    const body: WorkoutLogListResponse = {
      items: [workoutLog("session-1")],
      total: 1,
    };
    fetchMock.mockResolvedValue(jsonResponse(body));

    const result = await listWorkouts({ skip: 0, limit: 50 });

    expect(result.total).toBe(1);
    expect(result.items[0].elapsed_ms).toBe(12_000);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/workouts?");
    expect(String(url)).toContain("skip=0");
    expect(String(url)).toContain("limit=50");
    expect((init?.headers as Record<string, string>).Authorization).toMatch(
      /^Bearer /,
    );
  });

  it("pages through every workout", async () => {
    const firstPage = Array.from({ length: WORKOUT_PAGE_SIZE }, (_, i) =>
      workoutLog(`w-${i}`),
    );
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({ items: firstPage, total: WORKOUT_PAGE_SIZE + 2 }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          items: [workoutLog("w-last-1"), workoutLog("w-last-2")],
          total: WORKOUT_PAGE_SIZE + 2,
        }),
      );

    const items = await listAllWorkouts();

    expect(items).toHaveLength(WORKOUT_PAGE_SIZE + 2);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("creates a workout log", async () => {
    fetchMock.mockResolvedValue(jsonResponse(workoutLog("session-1"), 201));

    await createWorkout({
      id: "session-1",
      client_id: "session-1",
      date: "2026-09-08T12:00:00.000Z",
      elapsed_ms: 12_000,
      exercises: [{ name: "Squat", sets: [{ weight: 60, reps: 8 }] }],
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/workouts");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      id: "session-1",
      client_id: "session-1",
      date: "2026-09-08T12:00:00.000Z",
      elapsed_ms: 12_000,
      exercises: [{ name: "Squat", sets: [{ weight: 60, reps: 8 }] }],
    });
  });

  it("updates and deletes a workout log", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(workoutLog("session-1", 45_000)))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await updateWorkout("session-1", { elapsed_ms: 45_000 });
    await deleteWorkout("session-1");

    expect(fetchMock.mock.calls[0][1]?.method).toBe("PATCH");
    expect(String(fetchMock.mock.calls[1][0])).toContain("/workouts/session-1");
    expect(fetchMock.mock.calls[1][1]?.method).toBe("DELETE");
  });

  it("fetches one workout by id", async () => {
    fetchMock.mockResolvedValue(jsonResponse(workoutLog("session-1")));

    const result = await getWorkout("session-1");

    expect(result.id).toBe("session-1");
    expect(String(fetchMock.mock.calls[0][0])).toContain("/workouts/session-1");
  });
});
