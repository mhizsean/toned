import { getApiBaseUrl } from "./config";
import { ApiError, parseApiErrorDetail } from "./errors";
import { getAccessToken } from "./tokenStorage";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ApiRequestOptions = {
  method?: HttpMethod;
  body?: unknown;
  auth?: boolean;
  accessToken?: string | null;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

async function parseJsonSafe(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    method = "GET",
    body,
    auth = true,
    accessToken,
    headers = {},
    signal,
  } = options;

  const url = `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;

  const requestHeaders: Record<string, string> = {
    Accept: "application/json",
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
  }

  let bearer = accessToken;
  if (bearer === undefined && auth) {
    bearer = await getAccessToken();
  }
  if (bearer) {
    requestHeaders.Authorization = `Bearer ${bearer}`;
  }

  const response = await fetch(url, {
    method,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });

  const payload = await parseJsonSafe(response);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      parseApiErrorDetail(
        payload,
        response.statusText || `Request failed (${response.status})`,
      ),
      payload,
    );
  }

  return payload as T;
}
