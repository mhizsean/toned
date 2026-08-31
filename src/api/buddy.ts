import { apiRequest } from "./client";
import type {
  BuddyActivityItem as ApiActivityItem,
  BuddyActivityResponse,
  BuddyCheerResponse,
  BuddyEodNudgeResponse,
  BuddyHomeRecord as ApiHomeRecord,
  BuddyHomeResponse,
  BuddyNudgeResponse,
  BuddyPersonPublic,
  BuddyPresenceStatus,
  BuddyPushTokenResponse,
  BuddyReaction,
  BuddyRecordReactionsResponse,
  BuddySearchResponse,
  BuddyStateResponse,
} from "./types/buddy";
import type {
  BuddyActivityItem,
  BuddyHome,
  BuddyPerson,
  BuddyRecord,
  BuddyState,
} from "../types/buddy";

export type BuddyInviteTarget =
  | { email: string; username?: never }
  | { username: string; email?: never };

function encodePath(segment: string): string {
  return encodeURIComponent(segment);
}

export function personFromApi(raw: BuddyPersonPublic): BuddyPerson {
  return {
    id: raw.id,
    name: raw.name ?? "",
    username: raw.username ?? "",
    avatarId: raw.avatar_id ?? null,
    goals: Array.isArray(raw.goals) ? [...raw.goals] : [],
    experience: raw.experience ?? null,
    frequency: raw.frequency ?? null,
    invitedYou: Boolean(raw.invited_you),
  };
}

export function buddyStateFromApi(raw: BuddyStateResponse): BuddyState {
  return {
    status: raw.status,
    person: raw.person ? personFromApi(raw.person) : null,
    inviteId: raw.invite_id ?? null,
    declinedNotice: Boolean(raw.declined_notice),
  };
}

function recordFromApi(raw: ApiHomeRecord): BuddyRecord {
  return {
    id: raw.id,
    owner: raw.owner,
    exercise: raw.exercise,
    primary: raw.primary,
    ago: raw.ago,
    reactions: [...(raw.reactions ?? [])],
  };
}

export function buddyHomeFromApi(raw: BuddyHomeResponse): BuddyHome {
  return {
    person: personFromApi(raw.person),
    trainingStatus: raw.training_status,
    sessionLabel: raw.session_label ?? "",
    updatedAt: raw.updated_at ?? null,
    streakDays: raw.streak_days ?? 0,
    yourWeekSessions: raw.your_week_sessions ?? 0,
    buddyWeekSessions: raw.buddy_week_sessions ?? 0,
    yourRecords: (raw.your_records ?? []).map(recordFromApi),
    buddyRecords: (raw.buddy_records ?? []).map(recordFromApi),
    nudgesUsed: raw.nudges_used ?? 0,
    nudgesLeft: raw.nudges_left ?? 0,
    nudgeLimit: raw.nudge_limit ?? 3,
  };
}

function activityFromApi(raw: ApiActivityItem): BuddyActivityItem {
  return {
    id: raw.id,
    section: raw.section,
    timeLabel: raw.time_label,
    kind: raw.kind,
    title: raw.title,
    detail: raw.detail ?? undefined,
    canCheer: Boolean(raw.can_cheer),
    cheered: Boolean(raw.cheered),
  };
}

export function searchBuddies(query: string) {
  const q = query.trim();
  const qs = q ? `?q=${encodeURIComponent(q)}` : "";
  return apiRequest<BuddySearchResponse>(`/buddies/search${qs}`).then((res) => ({
    users: (res.users ?? []).map(personFromApi),
  }));
}

export function getBuddy() {
  return apiRequest<BuddyStateResponse>("/buddy").then(buddyStateFromApi);
}

export function createBuddyInvite(target: BuddyInviteTarget) {
  const body =
    typeof target.email === "string"
      ? { email: target.email.trim() }
      : { username: target.username.trim() };
  return apiRequest<BuddyStateResponse>("/buddy/invites", {
    method: "POST",
    body,
  }).then(buddyStateFromApi);
}

export function acceptBuddyInvite(inviteId: string) {
  return apiRequest<BuddyStateResponse>(
    `/buddy/invites/${encodePath(inviteId)}/accept`,
    { method: "POST" },
  ).then(buddyStateFromApi);
}

export function declineBuddyInvite(inviteId: string) {
  return apiRequest<BuddyStateResponse>(
    `/buddy/invites/${encodePath(inviteId)}/decline`,
    { method: "POST" },
  ).then(buddyStateFromApi);
}

export function cancelBuddyInvite(inviteId: string) {
  return apiRequest<BuddyStateResponse>(
    `/buddy/invites/${encodePath(inviteId)}`,
    { method: "DELETE" },
  ).then(buddyStateFromApi);
}

export function removeBuddy() {
  return apiRequest<BuddyStateResponse>("/buddy", { method: "DELETE" }).then(
    buddyStateFromApi,
  );
}

export function blockBuddy(userId?: string) {
  return apiRequest<BuddyStateResponse>("/buddy/block", {
    method: "POST",
    body: userId ? { user_id: userId } : {},
  }).then(buddyStateFromApi);
}

export function getBuddyHome() {
  return apiRequest<BuddyHomeResponse>("/buddy/home").then(buddyHomeFromApi);
}

export function setBuddyPresence(
  status: BuddyPresenceStatus,
  sessionLabel?: string,
) {
  return apiRequest<BuddyHomeResponse>("/buddy/presence", {
    method: "POST",
    body: {
      status,
      session_label: sessionLabel ?? null,
    },
  }).then(buddyHomeFromApi);
}

export type BuddyNudgeResult = {
  used: number;
  left: number;
  limit: number;
};

export function nudgeBuddy(): Promise<BuddyNudgeResult> {
  return apiRequest<BuddyNudgeResponse>("/buddy/nudge", { method: "POST" }).then(
    (res) => ({
      used: res.used,
      left: res.left,
      limit: res.limit ?? 3,
    }),
  );
}

export function getBuddyActivity() {
  return apiRequest<BuddyActivityResponse>("/buddy/activity").then((res) => ({
    items: (res.items ?? []).map(activityFromApi),
  }));
}

export type BuddyCheerResult = {
  id: string;
  cheered: boolean;
};

export function cheerBuddyActivity(activityId: string): Promise<BuddyCheerResult> {
  return apiRequest<BuddyCheerResponse>(
    `/buddy/activity/${encodePath(activityId)}/cheer`,
    { method: "POST" },
  ).then((res) => ({
    id: res.id,
    cheered: Boolean(res.cheered),
  }));
}

export type BuddyRecordReactionsResult = {
  id: string;
  reactions: BuddyReaction[];
};

export function toggleBuddyRecordReaction(
  recordId: string,
  reaction: BuddyReaction,
): Promise<BuddyRecordReactionsResult> {
  return apiRequest<BuddyRecordReactionsResponse>(
    `/buddy/records/${encodePath(recordId)}/reactions`,
    { method: "PUT", body: { reaction } },
  ).then((res) => ({
    id: res.id,
    reactions: [...(res.reactions ?? [])],
  }));
}

export function registerBuddyPushToken(token: string) {
  return apiRequest<BuddyPushTokenResponse>("/buddy/push-token", {
    method: "POST",
    body: { token },
  });
}

export function unregisterBuddyPushToken(token: string) {
  return apiRequest<BuddyPushTokenResponse>("/buddy/push-token", {
    method: "DELETE",
    body: { token },
  });
}

export function reportBuddyEodNudge(dayKey: string) {
  return apiRequest<BuddyEodNudgeResponse>("/buddy/eod-nudge", {
    method: "POST",
    body: { day_key: dayKey },
  });
}
