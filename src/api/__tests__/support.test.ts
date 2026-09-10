import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { submitSupport } from "../support";
import { clearAuthTokens, setAuthTokens } from "../tokenStorage";

const fetchMock = jest.fn<typeof fetch>();

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("support api", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await clearAuthTokens();
    await setAuthTokens({ accessToken: "test-token" });
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("posts the support message", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: "msg-1" }));

    const result = await submitSupport({
      username: "seanseun",
      email: "sean@example.com",
      category: "feedback",
      message: "Love the rest timer.",
    });

    expect(result).toEqual({ id: "msg-1" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/support");
    expect(init).toEqual(
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          username: "seanseun",
          email: "sean@example.com",
          category: "feedback",
          message: "Love the rest timer.",
        }),
      }),
    );
  });
});
