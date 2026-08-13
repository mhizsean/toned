import AsyncStorage from "@react-native-async-storage/async-storage";

export const ACCESS_TOKEN_KEY = "toned_access_token";
export const REFRESH_TOKEN_KEY = "toned_refresh_token";

export type AuthTokens = {
  accessToken: string;
  refreshToken: string | null;
};

export async function getAccessToken(): Promise<string | null> {
  return AsyncStorage.getItem(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return AsyncStorage.getItem(REFRESH_TOKEN_KEY);
}

export async function getAuthTokens(): Promise<AuthTokens | null> {
  const [accessToken, refreshToken] = await Promise.all([
    getAccessToken(),
    getRefreshToken(),
  ]);
  if (!accessToken) return null;
  return { accessToken, refreshToken };
}

export async function setAuthTokens(tokens: {
  accessToken: string;
  refreshToken?: string | null;
}): Promise<void> {
  await AsyncStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
  if (tokens.refreshToken) {
    await AsyncStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  } else if (tokens.refreshToken === null) {
    await AsyncStorage.removeItem(REFRESH_TOKEN_KEY);
  }
}

export async function clearAuthTokens(): Promise<void> {
  await AsyncStorage.multiRemove([ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY]);
}
