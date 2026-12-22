import AsyncStorage from "@react-native-async-storage/async-storage";
import { getToday } from "../constants/planning";
import type { Session, WeeklySchedule } from "../types";
import {
  NOTIFICATION_IDS,
  type NotificationPrefs,
} from "./constants";
import { decideEndOfDayReminder, endOfDayCopy } from "./endOfDayDecision";
import { decideSessionIdleReminder } from "./inactivityDecision";
import { decideMorningPlanReminder, morningPlanCopy } from "./morningDecision";
import { getNotificationPrefs, getNotificationsMaster } from "./preferences";
import { cancelNotification, scheduleAt } from "./service";
import { decideStreakReminder, streakRiskCopy } from "./streakDecision";
import { decideWeeklyPlanReminder, weeklyPlanCopy } from "./weeklyPlanDecision";

async function livePrefs(): Promise<NotificationPrefs | null> {
  if (!(await getNotificationsMaster())) return null;
  return getNotificationPrefs();
}

export async function syncEndOfDayReminder(input: {
  weeklySchedule: WeeklySchedule;
  sessions: Session[];
  finishedForTodayDate: string | null | undefined;
  now?: Date;
}): Promise<void> {
  const prefs = await livePrefs();
  if (!prefs?.endOfDay) {
    await cancelNotification(NOTIFICATION_IDS.endOfDay);
    return;
  }

  const decision = decideEndOfDayReminder({
    todayPlan: input.weeklySchedule[getToday()],
    sessions: input.sessions,
    finishedForTodayDate: input.finishedForTodayDate,
    now: input.now,
  });

  if (decision.kind === "none") {
    await cancelNotification(NOTIFICATION_IDS.endOfDay);
    return;
  }

  const copy = endOfDayCopy(decision.dayType);
  await scheduleAt({
    identifier: NOTIFICATION_IDS.endOfDay,
    title: copy.title,
    body: copy.body,
    fireAt: decision.fireAt,
    type: "end-of-day",
  });
}

const IDLE_CATCHUP_KEY = "toned_session_idle_catchup";

async function catchUpFireAt(
  sessionId: string,
  kind: "running" | "paused",
  anchor: string,
  fireAt: Date,
  now: number,
): Promise<Date | null> {
  const stamp = `${sessionId}:${kind}:${anchor}`;
  if (fireAt.getTime() > now + 1000) {
    try {
      await AsyncStorage.setItem(IDLE_CATCHUP_KEY, stamp);
    } catch {
      // Scheduling still proceeds if storage is unavailable.
    }
    return fireAt;
  }

  try {
    const previous = await AsyncStorage.getItem(IDLE_CATCHUP_KEY);
    if (previous === stamp) return null;
    await AsyncStorage.setItem(IDLE_CATCHUP_KEY, stamp);
  } catch {
    // Still send one catch-up if storage is unavailable.
  }
  return new Date(now + 2000);
}

export async function syncSessionInactivityReminder(
  session: Session | null | undefined,
  now: number = Date.now(),
): Promise<void> {
  const prefs = await livePrefs();
  const decision = decideSessionIdleReminder(session);
  if (!prefs?.sessionInactivity || decision.kind === "none" || !session) {
    await Promise.all([
      cancelNotification(NOTIFICATION_IDS.sessionInactivity),
      cancelNotification(NOTIFICATION_IDS.sessionPaused),
    ]);
    return;
  }

  const fireAt = await catchUpFireAt(
    session.id,
    decision.kind,
    decision.anchor,
    decision.fireAt,
    now,
  );
  if (!fireAt) {
    await cancelNotification(
      decision.kind === "running"
        ? NOTIFICATION_IDS.sessionPaused
        : NOTIFICATION_IDS.sessionInactivity,
    );
    return;
  }

  if (decision.kind === "running") {
    await cancelNotification(NOTIFICATION_IDS.sessionPaused);
    await scheduleAt({
      identifier: NOTIFICATION_IDS.sessionInactivity,
      title: "Session still running",
      body: "You haven’t logged a set in 15 minutes. Log one or pause if you’re done.",
      fireAt,
      type: "session-inactivity",
    });
    return;
  }

  await cancelNotification(NOTIFICATION_IDS.sessionInactivity);
  await scheduleAt({
    identifier: NOTIFICATION_IDS.sessionPaused,
    title: "Session still paused",
    body: "Your workout has been paused for 30 minutes. Resume or finish it.",
    fireAt,
    type: "session-inactivity",
  });
}

export async function syncRestCompleteNotification(
  endsAtMs: number | null,
): Promise<void> {
  const prefs = await livePrefs();
  if (!prefs?.restComplete || endsAtMs == null || endsAtMs <= Date.now()) {
    await cancelNotification(NOTIFICATION_IDS.restComplete);
    return;
  }

  await scheduleAt({
    identifier: NOTIFICATION_IDS.restComplete,
    title: "Rest over",
    body: "Time for the next set.",
    fireAt: new Date(endsAtMs),
    type: "rest",
  });
}

export async function syncMorningPlanReminder(input: {
  weeklySchedule: WeeklySchedule;
  sessions: Session[];
  finishedForTodayDate: string | null | undefined;
  now?: Date;
}): Promise<void> {
  const prefs = await livePrefs();
  if (!prefs?.morningPlan) {
    await cancelNotification(NOTIFICATION_IDS.morningPlan);
    return;
  }

  const decision = decideMorningPlanReminder(input);
  if (decision.kind === "none") {
    await cancelNotification(NOTIFICATION_IDS.morningPlan);
    return;
  }

  const copy = morningPlanCopy({
    type: decision.dayType,
    focuses: decision.focuses,
  });
  await scheduleAt({
    identifier: NOTIFICATION_IDS.morningPlan,
    title: copy.title,
    body: copy.body,
    fireAt: decision.fireAt,
    type: "morning-plan",
  });
}

export async function syncStreakReminder(input: {
  sessions: Session[];
  now?: Date;
}): Promise<void> {
  const prefs = await livePrefs();
  if (!prefs?.streakAtRisk) {
    await cancelNotification(NOTIFICATION_IDS.streakAtRisk);
    return;
  }

  const decision = decideStreakReminder(input);
  if (decision.kind === "none") {
    await cancelNotification(NOTIFICATION_IDS.streakAtRisk);
    return;
  }

  const copy = streakRiskCopy(decision.days);
  await scheduleAt({
    identifier: NOTIFICATION_IDS.streakAtRisk,
    title: copy.title,
    body: copy.body,
    fireAt: decision.fireAt,
    type: "streak-at-risk",
  });
}

export async function syncWeeklyPlanReminder(input: {
  weeklySchedule: WeeklySchedule;
  now?: Date;
}): Promise<void> {
  const prefs = await livePrefs();
  if (!prefs?.weeklyPlan) {
    await cancelNotification(NOTIFICATION_IDS.weeklyPlan);
    return;
  }

  const decision = decideWeeklyPlanReminder(input);
  if (decision.kind === "none") {
    await cancelNotification(NOTIFICATION_IDS.weeklyPlan);
    return;
  }

  const copy = weeklyPlanCopy();
  await scheduleAt({
    identifier: NOTIFICATION_IDS.weeklyPlan,
    title: copy.title,
    body: copy.body,
    fireAt: decision.fireAt,
    type: "weekly-plan",
  });
}

export async function syncScheduledReminders(input: {
  weeklySchedule: WeeklySchedule;
  sessions: Session[];
  finishedForTodayDate: string | null | undefined;
}): Promise<void> {
  await Promise.all([
    syncEndOfDayReminder(input),
    syncMorningPlanReminder(input),
    syncStreakReminder({ sessions: input.sessions }),
    syncWeeklyPlanReminder({ weeklySchedule: input.weeklySchedule }),
  ]);
}

export async function cancelAllTonedNotifications(): Promise<void> {
  await Promise.all(
    Object.values(NOTIFICATION_IDS).map((id) => cancelNotification(id)),
  );
}
