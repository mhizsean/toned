import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getProfile, listAvatars, updateProfile } from "../profile";
import { clearAuthTokens, setAuthTokens } from "../tokenStorage";
import type { ProfileResponse } from "../types/profile";

const fetchMock = jest.fn<typeof fetch>();

function emptyProfile(): ProfileResponse {
  return {
    name: "",
    age: "",
    gender: null,
    goals: [],
    frequency: null,
    experience: null,
    session_length: null,
    limitations: "",
    height: "",
    height_unit: "cm",
    weight: "",
    weight_unit: "kg",
    body_goal: "",
    body_goal_date: "",
    train_location: null,
    favourite_exercises: [],
    avatar_id: null,
    updated_at: null,
  };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("profile api", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await clearAuthTokens();
    await setAuthTokens({ accessToken: "test-token" });
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("fetches the signed-in profile", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ ...emptyProfile(), name: "Sam", avatar_id: "toned-avatar-01" }),
    );

    const result = await getProfile();

    expect(result.name).toBe("Sam");
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/profile");
    expect((init?.headers as Record<string, string>).Authorization).toMatch(
      /^Bearer /,
    );
  });

  it("patches profile fields", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ ...emptyProfile(), name: "Sam", updated_at: "2026-08-27T00:00:00Z" }),
    );

    await updateProfile({ name: "Sam", avatar_id: "toned-avatar-11" });

    const [, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toEqual({
      name: "Sam",
      avatar_id: "toned-avatar-11",
    });
  });

  it("lists avatars without auth", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        avatars: [{ id: "toned-avatar-01", url: "/profile/avatars/toned-avatar-01" }],
      }),
    );

    const result = await listAvatars();

    expect(result.avatars).toHaveLength(1);
    const [, init] = fetchMock.mock.calls[0];
    expect(String(fetchMock.mock.calls[0][0])).toContain("/profile/avatars");
    expect((init?.headers as Record<string, string>).Authorization).toBeUndefined();
  });
});
