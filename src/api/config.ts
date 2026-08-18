const DEFAULT_API_URL = "http://localhost:8000/api/v1";

export function getApiBaseUrl(): string {
  const url =
    process.env.EXPO_PUBLIC_API_URL?.trim() ||
    process.env.EXPO_PUBLIC_API_URL_LOCAL?.trim() ||
    DEFAULT_API_URL;
  return url.replace(/\/$/, "");
}
