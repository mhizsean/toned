import { getApiBaseUrl } from "./config";
import {
  clearAuthTokens,
  getRefreshToken,
  setAuthTokens,
} from "./tokenStorage";

/** Single-flight refresh so parallel 401s share one refresh call. */
let refreshInFlight: Promise<string | null> | null = null;

/**
 * Exchange the stored refresh token for a new access token.
 * Returns the new access token, or null if refresh failed (tokens cleared).
 */
export async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) return null;

    try {
      const response = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!response.ok) {
        // Only drop the session when the refresh token is actually rejected.
        // Network / 5xx must not sign the user out.
        if (response.status === 400 || response.status === 401 || response.status === 403) {
          await clearAuthTokens();
        }
        return null;
      }

      const data = (await response.json()) as {
        access_token?: string | null;
        refresh_token?: string | null;
      };

      if (!data.access_token) {
        await clearAuthTokens();
        return null;
      }

      await setAuthTokens({
        accessToken: data.access_token,
        refreshToken: data.refresh_token ?? refreshToken,
      });
      return data.access_token;
    } catch {
      return null;
    }
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}
