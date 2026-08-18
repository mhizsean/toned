import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  addLibraryItem,
  getLibrary,
  removeLibraryItem,
  replaceLibrary,
} from "../library";
import { clearAuthTokens, setAuthTokens } from "../tokenStorage";
import type { LibraryResponse } from "../types/library";

const fetchMock = jest.fn<typeof fetch>();

function libraryResponse(items: LibraryResponse["items"] = []): LibraryResponse {
  return {
    items,
    updated_at: "2026-08-18T00:00:00Z",
  };
}

function jsonResponse(body: LibraryResponse, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("library api", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await clearAuthTokens();
    await setAuthTokens({ accessToken: "test-token" });
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("fetches the saved library with auth", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        libraryResponse([
          { id: "0662", name: "push-up" },
          { id: null, name: "My Custom Curl" },
        ]),
      ),
    );

    const result = await getLibrary();

    expect(result.items).toHaveLength(2);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/library");
    expect((init?.headers as Record<string, string>).Authorization).toMatch(
      /^Bearer /,
    );
  });

  it("replaces the full library list", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(libraryResponse([{ id: "0001", name: "3/4 sit-up" }])),
    );

    await replaceLibrary({
      items: [{ id: "0001", name: "3/4 sit-up" }],
    });

    const [, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({
      items: [{ id: "0001", name: "3/4 sit-up" }],
    });
  });

  it("adds one library item", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(libraryResponse([{ id: "0662", name: "push-up" }])),
    );

    await addLibraryItem({ id: "0662", name: "push-up" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/library/items");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      id: "0662",
      name: "push-up",
    });
  });

  it("removes a library item by id and name", async () => {
    fetchMock.mockResolvedValue(jsonResponse(libraryResponse()));

    await removeLibraryItem({ id: "0662", name: "push-up" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/library/items?");
    expect(String(url)).toContain("id=0662");
    expect(String(url)).toContain("name=push-up");
    expect(init?.method).toBe("DELETE");
  });
});
