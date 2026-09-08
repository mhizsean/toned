import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fullSync, mergeSync, pullSync, pushSync } from "../sync";
import { clearAuthTokens, setAuthTokens } from "../tokenStorage";
import type { SyncPullResponse, SyncPushResponse } from "../types/sync";

const fetchMock = jest.fn<typeof fetch>();

function pullBody(): SyncPullResponse {
  return {
    workouts: [],
    schedule: { schedule: {}, updated_at: null },
    library: { items: [], updated_at: null },
    preferences: {
      weight_unit: "kg",
      buddy_nudge_limit: 3,
      notify_buddy_completed: true,
      notify_buddy_started: false,
      notify_buddy_nudge: true,
      notify_buddy_eod: true,
      notify_buddy_reacted: false,
      notifications_enabled: true,
      signup_nudge_last_shown_at: null,
      signup_nudge_dismissed_at: null,
      updated_at: null,
    },
    custom_exercises: [],
    templates: [],
    server_time: "2026-09-08T12:00:00.000Z",
  };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("sync api", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await clearAuthTokens();
    await setAuthTokens({ accessToken: "test-token" });
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("pushes a local snapshot", async () => {
    const pushed: SyncPushResponse = {
      ...pullBody(),
      schedule: null,
      library: null,
      preferences: null,
    };
    fetchMock.mockResolvedValue(jsonResponse(pushed));

    await pushSync({
      workouts: [
        {
          id: "s1",
          client_id: "s1",
          date: "2026-09-08T12:00:00.000Z",
          elapsed_ms: 1000,
          exercises: [{ name: "Squat", sets: [{ weight: 60, reps: 8 }] }],
        },
      ],
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/sync/push");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body)).workouts).toHaveLength(1);
    expect((init?.headers as Record<string, string>).Authorization).toMatch(
      /^Bearer /,
    );
  });

  it("pulls cloud state", async () => {
    fetchMock.mockResolvedValue(jsonResponse(pullBody()));

    const result = await pullSync();

    expect(result.workouts).toEqual([]);
    expect(String(fetchMock.mock.calls[0][0])).toContain("/sync/pull");
    expect(fetchMock.mock.calls[0][1]?.method ?? "GET").toBe("GET");
  });

  it("runs a full push-then-pull", async () => {
    fetchMock.mockResolvedValue(jsonResponse(pullBody()));

    await fullSync({ library: [{ id: "0662", name: "push-up" }] });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/sync/full");
    expect(init?.method).toBe("POST");
  });

  it("merges a guest snapshot with prefer_local", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ ...pullBody(), strategy: "prefer_local", notes: [] }),
    );

    await mergeSync({
      local: { workouts: [] },
      strategy: "prefer_local",
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/sync/merge");
    expect(JSON.parse(String(init?.body))).toEqual({
      local: { workouts: [] },
      strategy: "prefer_local",
    });
  });
});
