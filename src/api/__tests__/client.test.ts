import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { ApiError, parseApiErrorDetail } from "../errors";
import { apiRequest } from "../client";
import { setAuthTokens, clearAuthTokens } from "../tokenStorage";
import AsyncStorage from "@react-native-async-storage/async-storage";

const fetchMock = jest.fn<typeof fetch>();

describe("parseApiErrorDetail", () => {
  it("reads FastAPI string detail", () => {
    expect(parseApiErrorDetail({ detail: "Nope" }, "fallback")).toBe("Nope");
  });

  it("joins validation errors", () => {
    expect(
      parseApiErrorDetail(
        { detail: [{ msg: "too short" }, { msg: "required" }] },
        "fallback",
      ),
    ).toBe("too short; required");
  });
});

describe("apiRequest", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await clearAuthTokens();
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("sends JSON and returns parsed body", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await apiRequest<{ ok: boolean }>("/health", {
      method: "GET",
      auth: false,
    });

    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/api/v1/health");
    expect(init?.method).toBe("GET");
  });

  it("attaches bearer token when auth is enabled", async () => {
    await setAuthTokens({ accessToken: "tok-123" });
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ user: { id: "1" } }), { status: 200 }),
    );

    await apiRequest("/auth/me");

    const [, init] = fetchMock.mock.calls[0];
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer tok-123");
  });

  it("throws ApiError on failure", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ detail: "Invalid credentials" }), {
        status: 401,
      }),
    );

    await expect(
      apiRequest("/auth/signin", {
        method: "POST",
        body: { email: "a@b.com", password: "x" },
        auth: false,
      }),
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
      detail: "Invalid credentials",
    } satisfies Partial<ApiError>);
  });

  it("refreshes and retries once on 401", async () => {
    await setAuthTokens({
      accessToken: "expired",
      refreshToken: "refresh-me",
    });

    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: "Invalid or expired token" }), {
          status: 401,
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            access_token: "fresh",
            refresh_token: "refresh-2",
            user: { id: "u1" },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "ok" }), { status: 200 }),
      );

    const result = await apiRequest<{ message: string }>("/auth/reset-data", {
      method: "POST",
    });

    expect(result).toEqual({ message: "ok" });
    expect(fetchMock).toHaveBeenCalledTimes(3);

    const refreshCall = fetchMock.mock.calls[1];
    expect(String(refreshCall[0])).toContain("/auth/refresh");

    const retryInit = fetchMock.mock.calls[2][1];
    const headers = retryInit?.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer fresh");
  });
});
