import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { refreshAccessToken } from "../sessionRefresh";
import {
  clearAuthTokens,
  getAccessToken,
  setAuthTokens,
} from "../tokenStorage";

const fetchMock = jest.fn<typeof fetch>();

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("refreshAccessToken", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await clearAuthTokens();
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("stores the rotated tokens", async () => {
    await setAuthTokens({
      accessToken: "old",
      refreshToken: "refresh-me",
    });
    fetchMock.mockResolvedValue(
      jsonResponse({
        access_token: "fresh",
        refresh_token: "refresh-2",
      }),
    );

    await expect(refreshAccessToken()).resolves.toBe("fresh");
    expect(await getAccessToken()).toBe("fresh");
  });

  it("clears tokens when the refresh token is rejected", async () => {
    await setAuthTokens({
      accessToken: "old",
      refreshToken: "bad",
    });
    fetchMock.mockResolvedValue(jsonResponse({ detail: "invalid" }, 401));

    await expect(refreshAccessToken()).resolves.toBeNull();
    expect(await getAccessToken()).toBeNull();
  });

  it("keeps tokens when refresh fails with a server error", async () => {
    await setAuthTokens({
      accessToken: "old",
      refreshToken: "refresh-me",
    });
    fetchMock.mockResolvedValue(jsonResponse({ detail: "unavailable" }, 503));

    await expect(refreshAccessToken()).resolves.toBeNull();
    expect(await getAccessToken()).toBe("old");
  });
});
