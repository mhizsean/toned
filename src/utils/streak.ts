import { Session } from "../types";
import { getCalendarDayKey } from "./sessionHistory";

function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function shiftDayKey(dayKey: string, deltaDays: number): string {
  const [year, month, day] = dayKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + deltaDays);
  return toLocalDayKey(date);
}

/** Unique calendar days that have at least one session, newest first. */
export function getWorkoutDayKeys(sessions: Session[]): string[] {
  const keys = new Set<string>();
  for (const session of sessions) {
    keys.add(getCalendarDayKey(session.date));
  }
  return Array.from(keys).sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
}

/**
 * Consecutive workout-day streak ending today or yesterday.
 * Rest days without a session break the streak.
 */
export function getCurrentStreak(
  sessions: Session[],
  ref: Date = new Date(),
): number {
  const days = getWorkoutDayKeys(sessions);
  if (days.length === 0) return 0;

  const todayKey = toLocalDayKey(ref);
  const yesterdayKey = shiftDayKey(todayKey, -1);
  const latest = days[0];

  if (latest !== todayKey && latest !== yesterdayKey) return 0;

  let streak = 1;
  let expected = shiftDayKey(latest, -1);

  for (let i = 1; i < days.length; i++) {
    if (days[i] !== expected) break;
    streak += 1;
    expected = shiftDayKey(expected, -1);
  }

  return streak;
}

/** Streak is live from yesterday but nothing is logged today yet. */
export function isStreakAtRisk(
  sessions: Session[],
  ref: Date = new Date(),
): { atRisk: boolean; days: number } {
  const days = getCurrentStreak(sessions, ref);
  if (days <= 0) return { atRisk: false, days: 0 };
  const todayKey = toLocalDayKey(ref);
  const workedToday = getWorkoutDayKeys(sessions).includes(todayKey);
  return { atRisk: !workedToday, days };
}

export type StreakDisplay = {
  label: string;
  detail: string | null;
  isEmpty: boolean;
};

/** Copy for the welcome streak pill. */
export function formatStreakDisplay(streakDays: number): StreakDisplay {
  if (streakDays <= 0) {
    return {
      label: "START YOUR STREAK",
      detail: null,
      isEmpty: true,
    };
  }

  if (streakDays < 7) {
    return {
      label: `${streakDays}-DAY STREAK`,
      detail: null,
      isEmpty: false,
    };
  }

  const weeks = Math.floor(streakDays / 7);
  return {
    label: `${weeks}-WEEK STREAK`,
    detail: `${streakDays} days`,
    isEmpty: false,
  };
}
