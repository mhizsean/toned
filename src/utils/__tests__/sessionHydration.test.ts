import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { hydrateSessionFromMe } from "../../api/auth";
import { clearAuthTokens, setAuthTokens } from "../../api/tokenStorage";
import { useProfileStore } from "../../store/profileStore";
import { syncLocalProfileFromMe } from "../sessionHydration";

const mockHydrateSessionFromMe = jest.fn<typeof hydrateSessionFromMe>();

jest.mock("../../api/auth", () => ({
  hydrateSessionFromMe: (...args: Parameters<typeof hydrateSessionFromMe>) =>
    mockHydrateSessionFromMe(...args),
}));

describe("syncLocalProfileFromMe", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    await clearAuthTokens();
    useProfileStore.setState({
      profile: null,
      loaded: true,
      isSignedIn: false,
    });
  });

  it("signs the local profile in from /me", async () => {
    mockHydrateSessionFromMe.mockResolvedValue({
      status: "ok",
      user: {
        id: "u1",
        email: "sean@example.com",
        created_at: "2026-01-01T00:00:00Z",
      },
    });

    const result = await syncLocalProfileFromMe();
    expect(result.status).toBe("ok");
    expect(useProfileStore.getState().isSignedIn).toBe(true);
    expect(useProfileStore.getState().profile?.id).toBe("u1");
    expect(useProfileStore.getState().profile?.email).toBe("sean@example.com");
  });

  it("signs out locally on unauthorized", async () => {
    await setAuthTokens({ accessToken: "bad", refreshToken: "r" });
    await useProfileStore.getState().signIn({ email: "sean@example.com" });
    mockHydrateSessionFromMe.mockResolvedValue({ status: "unauthorized" });

    const result = await syncLocalProfileFromMe();
    expect(result.status).toBe("unauthorized");
    expect(useProfileStore.getState().isSignedIn).toBe(false);
    expect(useProfileStore.getState().profile).toBeNull();
  });

  it("leaves local profile alone when /me is unavailable", async () => {
    await useProfileStore.getState().signIn({ email: "sean@example.com" });
    mockHydrateSessionFromMe.mockResolvedValue({ status: "unavailable" });

    const result = await syncLocalProfileFromMe();
    expect(result.status).toBe("unavailable");
    expect(useProfileStore.getState().isSignedIn).toBe(true);
    expect(useProfileStore.getState().profile?.email).toBe("sean@example.com");
  });
});
