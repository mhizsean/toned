import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  signIn,
  signUp,
  verifyOtp,
  logout,
  restoreSession,
  resetCloudData,
  hydrateSessionFromMe,
  checkUsernameAvailable,
} from "../auth";
import {
  getAccessToken,
  clearAuthTokens,
  setAuthTokens,
} from "../tokenStorage";

const fetchMock = jest.fn<typeof fetch>();

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("auth api", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await clearAuthTokens();
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("persists tokens after sign-in", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        access_token: "access",
        refresh_token: "refresh",
        expires_in: 3600,
        token_type: "bearer",
        user: { id: "u1", email: "a@b.com" },
        message: null,
      }),
    );

    const session = await signIn({
      email: "a@b.com",
      password: "secret12",
    });

    expect(session.user?.id).toBe("u1");
    expect(await getAccessToken()).toBe("access");

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/auth/signin");
    expect(init?.method).toBe("POST");
  });

  it("posts signup without auth header", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          access_token: null,
          refresh_token: null,
          user: { id: "u1", email: "a@b.com" },
          message: "Check your email",
        },
        201,
      ),
    );

    await signUp({ email: "a@b.com", password: "secret12", username: "seanseun" });

    const [, init] = fetchMock.mock.calls[0];
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBeUndefined();
    expect(String(fetchMock.mock.calls[0][0])).toContain("/auth/signup");
  });

  it("verifies otp and stores session", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        access_token: "verified",
        refresh_token: "r",
        user: { id: "u1", email: "a@b.com" },
      }),
    );

    await verifyOtp({ email: "a@b.com", token: "123456" });
    expect(await getAccessToken()).toBe("verified");
  });

  it("clears tokens on logout even if request fails", async () => {
    await AsyncStorage.setItem("toned_access_token", "access");
    fetchMock.mockResolvedValue(
      jsonResponse({ detail: "expired" }, 401),
    );

    await expect(logout()).rejects.toBeTruthy();
    expect(await getAccessToken()).toBeNull();
  });

  it("restores a session from the refresh token", async () => {
    await setAuthTokens({
      accessToken: "old",
      refreshToken: "refresh-me",
    });
    fetchMock.mockResolvedValue(
      jsonResponse({
        access_token: "new-access",
        refresh_token: "new-refresh",
        user: { id: "u1", email: "a@b.com" },
      }),
    );

    const result = await restoreSession();
    expect(result.status).toBe("ok");
    expect(result.status === "ok" && result.session.access_token).toBe("new-access");
    expect(await getAccessToken()).toBe("new-access");
    expect(String(fetchMock.mock.calls[0][0])).toContain("/auth/refresh");
  });

  it("clears tokens when restoreSession refresh is rejected", async () => {
    await setAuthTokens({
      accessToken: "old",
      refreshToken: "bad",
    });
    fetchMock.mockResolvedValue(jsonResponse({ detail: "invalid" }, 401));

    const result = await restoreSession();
    expect(result.status).toBe("unauthorized");
    expect(await getAccessToken()).toBeNull();
  });

  it("keeps tokens when restoreSession cannot reach the server", async () => {
    await setAuthTokens({
      accessToken: "old",
      refreshToken: "refresh-me",
    });
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));

    const result = await restoreSession();
    expect(result.status).toBe("unavailable");
    expect(await getAccessToken()).toBe("old");
  });

  it("posts reset-data with the stored access token", async () => {
    await setAuthTokens({
      accessToken: "access",
      refreshToken: "refresh",
    });
    fetchMock.mockResolvedValue(
      jsonResponse({ message: "Cloud data reset (1 workouts, 0 custom exercises)" }),
    );

    const result = await resetCloudData();
    expect(result.message).toContain("Cloud data reset");

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/auth/reset-data");
    expect(init?.method).toBe("POST");
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer access");
  });

  it("hydrates from /auth/me when the token is valid", async () => {
    await setAuthTokens({
      accessToken: "access",
      refreshToken: "refresh",
    });
    fetchMock.mockResolvedValue(
      jsonResponse({
        user: {
          id: "u1",
          email: "a@b.com",
          created_at: "2026-01-01T00:00:00Z",
        },
      }),
    );

    const result = await hydrateSessionFromMe();
    expect(result).toEqual({
      status: "ok",
      user: {
        id: "u1",
        email: "a@b.com",
        created_at: "2026-01-01T00:00:00Z",
      },
    });
    expect(String(fetchMock.mock.calls[0][0])).toContain("/auth/me");
  });

  it("clears tokens when /auth/me returns 401", async () => {
    await setAuthTokens({
      accessToken: "bad",
      refreshToken: "refresh",
    });
    fetchMock.mockResolvedValue(jsonResponse({ detail: "Invalid or expired token" }, 401));

    const result = await hydrateSessionFromMe();
    expect(result).toEqual({ status: "unauthorized" });
    expect(await getAccessToken()).toBeNull();
  });

  it("keeps tokens when /auth/me is unavailable", async () => {
    await setAuthTokens({
      accessToken: "access",
      refreshToken: "refresh",
    });
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));

    const result = await hydrateSessionFromMe();
    expect(result).toEqual({ status: "unavailable" });
    expect(await getAccessToken()).toBe("access");
  });

  it("checks username availability without requiring a body", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ available: true, reason: null }),
    );

    const result = await checkUsernameAvailable("open_handle");

    expect(result).toEqual({ available: true, reason: null });
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      "/auth/username-available?username=open_handle",
    );
    expect(fetchMock.mock.calls[0][1]?.method).toBe("GET");
  });
});
