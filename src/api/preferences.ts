import { apiRequest } from "./client";

export type PreferencesResponse = {
  weight_unit: "kg" | "lb";
  buddy_nudge_limit: 2 | 3;
  notify_buddy_completed: boolean;
  notify_buddy_started: boolean;
  notify_buddy_nudge: boolean;
  notify_buddy_eod: boolean;
  notify_buddy_reacted: boolean;
  notifications_enabled: boolean;
  signup_nudge_last_shown_at: string | null;
  signup_nudge_dismissed_at: string | null;
  updated_at: string | null;
};

export type PreferencesUpdate = Partial<
  Pick<
    PreferencesResponse,
    | "weight_unit"
    | "buddy_nudge_limit"
    | "notify_buddy_completed"
    | "notify_buddy_started"
    | "notify_buddy_nudge"
    | "notify_buddy_eod"
    | "notify_buddy_reacted"
    | "notifications_enabled"
  >
>;

export function getPreferences() {
  return apiRequest<PreferencesResponse>("/api/v1/preferences");
}

export function patchPreferences(body: PreferencesUpdate) {
  return apiRequest<PreferencesResponse>("/api/v1/preferences", {
    method: "PATCH",
    body,
  });
}
