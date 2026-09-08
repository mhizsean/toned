import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { addTemplateToPlan } from "../templates";
import { clearAuthTokens, setAuthTokens } from "../tokenStorage";
import type { AddTemplateToPlanResponse } from "../types/templates";

const fetchMock = jest.fn<typeof fetch>();

function jsonResponse(body: AddTemplateToPlanResponse, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("templates api", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await clearAuthTokens();
    await setAuthTokens({ accessToken: "test-token" });
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("posts a template onto a weekday", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        schedule: {
          schedule: {
            Mon: {
              type: "gym",
              focuses: ["Glutes & Legs"],
              exercises: [{ id: null, name: "Glute Bridge" }],
            },
          },
          updated_at: "2026-09-08T00:00:00Z",
        },
        message: "Added to Mon (merge)",
      }),
    );

    const result = await addTemplateToPlan("glutes-legs-warmup", {
      day: "Mon",
      mode: "merge",
      day_type: "gym",
    });

    expect(result.message).toBe("Added to Mon (merge)");
    expect(result.schedule.schedule.Mon?.exercises[0]?.name).toBe("Glute Bridge");
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/templates/glutes-legs-warmup/add-to-plan");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      day: "Mon",
      mode: "merge",
      day_type: "gym",
    });
    expect((init?.headers as Record<string, string>).Authorization).toMatch(
      /^Bearer /,
    );
  });
});
