export const NOTIFICATIONS_ENABLED_KEY = "toned_notifications_enabled";
export const NOTIFICATION_PREFS_KEY = "toned_notification_prefs";

export const ANDROID_CHANNEL_ID = "toned-reminders";

export const NOTIFICATION_KINDS = [
  "endOfDay",
  "sessionInactivity",
  "restComplete",
  "morningPlan",
  "streakAtRisk",
  "weeklyPlan",
  "buddyCompleted",
  "buddyStarted",
  "buddyNudge",
  "buddyReacted",
] as const;

export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export type NotificationPrefs = Record<NotificationKind, boolean>;

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  endOfDay: true,
  sessionInactivity: true,
  restComplete: true,
  morningPlan: true,
  streakAtRisk: true,
  weeklyPlan: true,
  buddyCompleted: true,
  buddyStarted: false,
  buddyNudge: true,
  buddyReacted: false,
};

export const NOTIFICATION_IDS = {
  endOfDay: "toned-end-of-day",
  sessionInactivity: "toned-session-inactivity",
  sessionPaused: "toned-session-paused",
  restComplete: "toned-rest-complete",
  morningPlan: "toned-morning-plan",
  streakAtRisk: "toned-streak-at-risk",
  weeklyPlan: "toned-weekly-plan",
} as const;

export const END_OF_DAY_HOUR = 19;
export const END_OF_DAY_MINUTE = 30;
export const LATEST_NUDGE_HOUR = 22;
export const LATEST_NUDGE_MINUTE = 30;
export const LATE_NUDGE_DELAY_MS = 15 * 60 * 1000;

export const SESSION_INACTIVITY_MS = 15 * 60 * 1000;
export const SESSION_PAUSED_MS = 30 * 60 * 1000;

export const MORNING_PLAN_HOUR = 8;
export const STREAK_RISK_HOUR = 9;
export const STREAK_RISK_LATEST_HOUR = 11;
export const WEEKLY_PLAN_HOUR = 19;
export const WEEKLY_PLAN_LATEST_HOUR = 21;
export const WEEKLY_PLAN_LATEST_MINUTE = 30;
