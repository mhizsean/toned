import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getPreferences, patchPreferences } from "../preferences";
import type { PreferencesResponse } from "../preferences";
import { clearAuthTokens, setAuthTokens } from "../tokenStorage";

const fetchMock = jest.fn<typeof fetch>();

function prefsResponse(
  overrides: Partial<PreferencesResponse> = {},
): PreferencesResponse {
  return {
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
    updated_at: "2026-09-08T12:00:00.000Z",
    ...overrides,
  };
}

function jsonResponse(body: PreferencesResponse, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("preferences api", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await clearAuthTokens();
    await setAuthTokens({ accessToken: "test-token" });
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("GETs /preferences once under the /api/v1 base", async () => {
    fetchMock.mockResolvedValue(jsonResponse(prefsResponse()));

    const result = await getPreferences();

    expect(result.weight_unit).toBe("kg");
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/v1\/preferences$/);
    expect(String(url)).not.toContain("/api/v1/api/v1/");
    expect((init?.headers as Record<string, string>).Authorization).toMatch(
      /^Bearer /,
    );
  });

  it("PATCHes notification fields on /preferences", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(prefsResponse({ notify_buddy_started: true })),
    );

    await patchPreferences({ notify_buddy_started: true });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/v1\/preferences$/);
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toEqual({
      notify_buddy_started: true,
    });
  });
});
