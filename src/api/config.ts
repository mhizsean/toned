const DEFAULT_API_URL = "http://localhost:8000/api/v1";

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/$/, "");
}

/**
 * Resolves the API base URL.
 * - `EXPO_PUBLIC_API_USE_LOCAL=true` → local backend
 * - otherwise → `EXPO_PUBLIC_API_URL` (Railway) when set
 */
export function getApiBaseUrl(): string {
  const useLocal =
    process.env.EXPO_PUBLIC_API_USE_LOCAL?.trim().toLowerCase() === "true";

  if (useLocal) {
    const local =
      process.env.EXPO_PUBLIC_API_URL_LOCAL?.trim() || DEFAULT_API_URL;
    return normalizeBaseUrl(local);
  }

  const remote = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (remote) return normalizeBaseUrl(remote);

  const localFallback = process.env.EXPO_PUBLIC_API_URL_LOCAL?.trim();
  if (localFallback) return normalizeBaseUrl(localFallback);

  return DEFAULT_API_URL;
}
