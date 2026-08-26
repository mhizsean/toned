import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  clearDaySchedule,
  getSchedule,
  replaceSchedule,
  upsertDaySchedule,
} from "../schedule";
import { clearAuthTokens, setAuthTokens } from "../tokenStorage";
import type { ScheduleResponse } from "../types/schedule";

const fetchMock = jest.fn<typeof fetch>();

function scheduleResponse(
  schedule: ScheduleResponse["schedule"] = {},
): ScheduleResponse {
  return {
    schedule,
    updated_at: "2026-08-18T00:00:00Z",
  };
}

function jsonResponse(body: ScheduleResponse, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("schedule api", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await clearAuthTokens();
    await setAuthTokens({ accessToken: "test-token" });
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("fetches the weekly schedule with auth", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        scheduleResponse({
          Mon: {
            type: "gym",
            focuses: ["Glutes & Legs"],
            exercises: [{ id: "0001", name: "3/4 sit-up" }],
          },
        }),
      ),
    );

    const result = await getSchedule();

    expect(result.schedule.Mon?.type).toBe("gym");
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/schedule");
    expect((init?.headers as Record<string, string>).Authorization).toMatch(
      /^Bearer /,
    );
  });

  it("replaces the full weekly schedule", async () => {
    fetchMock.mockResolvedValue(jsonResponse(scheduleResponse()));

    await replaceSchedule({
      schedule: {
        Wed: { type: "rest", focuses: [], exercises: [] },
      },
    });

    const [, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({
      schedule: {
        Wed: { type: "rest", focuses: [], exercises: [] },
      },
    });
  });

  it("upserts one day", async () => {
    fetchMock.mockResolvedValue(jsonResponse(scheduleResponse()));

    await upsertDaySchedule("Fri", {
      type: "home",
      focuses: ["Upper Body"],
      exercises: [{ id: null, name: "Push-Up" }],
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/schedule/Fri");
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({
      type: "home",
      focuses: ["Upper Body"],
      exercises: [{ id: null, name: "Push-Up" }],
    });
  });

  it("clears one day", async () => {
    fetchMock.mockResolvedValue(jsonResponse(scheduleResponse()));

    await clearDaySchedule("Fri");

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/schedule/Fri");
    expect(init?.method).toBe("DELETE");
  });
});
