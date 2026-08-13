import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  clearAuthTokens,
  getAccessToken,
  getAuthTokens,
  setAuthTokens,
} from "../tokenStorage";

describe("tokenStorage", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("stores and reads tokens", async () => {
    await setAuthTokens({
      accessToken: "access-1",
      refreshToken: "refresh-1",
    });

    expect(await getAccessToken()).toBe("access-1");
    expect(await getAuthTokens()).toEqual({
      accessToken: "access-1",
      refreshToken: "refresh-1",
    });
    expect(await AsyncStorage.getItem(ACCESS_TOKEN_KEY)).toBe("access-1");
    expect(await AsyncStorage.getItem(REFRESH_TOKEN_KEY)).toBe("refresh-1");
  });

  it("clears tokens", async () => {
    await setAuthTokens({
      accessToken: "access-1",
      refreshToken: "refresh-1",
    });
    await clearAuthTokens();

    expect(await getAccessToken()).toBeNull();
    expect(await getAuthTokens()).toBeNull();
  });
});
