import { apiRequest } from "./client";

export function registerBuddyPushToken(token: string) {
  return apiRequest<{ message: string }>("/api/v1/buddy/push-token", {
    method: "POST",
    body: { token },
  });
}

export function unregisterBuddyPushToken(token: string) {
  return apiRequest<{ message: string }>("/api/v1/buddy/push-token", {
    method: "DELETE",
    body: { token },
  });
}

export function reportBuddyEodNudge(dayKey: string) {
  return apiRequest<{ logged: boolean; day_key: string }>(
    "/api/v1/buddy/eod-nudge",
    {
      method: "POST",
      body: { day_key: dayKey },
    },
  );
}
