import { DaySchedule, Session } from "../types";
import {
  COMEBACK_GAP_DAYS,
  HOME_QUOTES,
  HomeQuoteCategory,
} from "../content/homeQuotes";
import { calculatePRs } from "./prCalculations";
import { getCurrentStreak, getWorkoutDayKeys } from "./streak";
import { isDoneForToday, isSameCalendarDay } from "./todayWorkout";

export type HomeQuoteInput = {
  sessions: Session[];
  activeSession: Session | null | undefined;
  todayPlan: DaySchedule | undefined;
  finishedForTodayDate: string | null | undefined;
  now?: Date;
};

export type HomeQuoteResult = {
  category: HomeQuoteCategory;
  title: string;
  subtitle: string | null;
};

function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function daysBetween(aKey: string, bKey: string): number {
  const [ay, am, ad] = aKey.split("-").map(Number);
  const [by, bm, bd] = bKey.split("-").map(Number);
  const a = new Date(ay, am - 1, ad);
  const b = new Date(by, bm - 1, bd);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function pickQuoteIndex(
  category: HomeQuoteCategory,
  dayKey: string,
  poolSize: number,
): number {
  if (poolSize <= 0) return 0;
  let hash = 0;
  const seed = `${dayKey}:${category}`;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash % poolSize;
}

export function interpolateQuote(template: string, streakDays: number): string {
  return template.replace(/\{n\}/g, String(Math.max(streakDays, 1)));
}

export function daysSinceLastSession(
  sessions: Session[],
  now: Date = new Date(),
): number | null {
  const keys = getWorkoutDayKeys(sessions);
  if (keys.length === 0) return null;
  return daysBetween(keys[0], toLocalDayKey(now));
}

export function hasNewPRToday(
  sessions: Session[],
  now: Date = new Date(),
): boolean {
  const prs = calculatePRs(sessions);
  return Object.values(prs).some((pr) => isSameCalendarDay(pr.date, now));
}

export function resolveHomeQuoteCategory(
  input: HomeQuoteInput,
): HomeQuoteCategory {
  const now = input.now ?? new Date();
  const streakDays = getCurrentStreak(input.sessions, now);

  if (input.activeSession) return "active";

  if (
    isDoneForToday(
      input.todayPlan,
      input.sessions,
      input.finishedForTodayDate,
      now,
    )
  ) {
    return "afterFinish";
  }

  if (hasNewPRToday(input.sessions, now)) return "newPR";

  const gap = daysSinceLastSession(input.sessions, now);
  if (gap != null && gap >= COMEBACK_GAP_DAYS) return "comeback";

  if (input.todayPlan?.type === "rest") return "rest";

  if (streakDays >= 2) return "streak";

  const hour = now.getHours();
  if (hour < 12) return "morning";
  if (hour >= 17) return "evening";

  if (input.sessions.length === 0) return "empty";
  return "default";
}

function buildSubtitle(
  category: HomeQuoteCategory,
  input: HomeQuoteInput,
  now: Date,
): string | null {
  if (category === "active") return "session in progress";
  if (category === "rest") return "rest day";
  if (category === "comeback") {
    const gap = daysSinceLastSession(input.sessions, now);
    if (gap != null) return `${gap} days away · glad you're back`;
    return "glad you're back";
  }
  if (category === "afterFinish" || category === "newPR") {
    const focus =
      input.todayPlan?.type !== "rest" && input.todayPlan?.focuses?.[0]
        ? input.todayPlan.focuses[0].toLowerCase()
        : null;
    return focus ? `workout complete · ${focus}` : "workout complete";
  }
  if (category === "streak") {
    const days = getCurrentStreak(input.sessions, now);
    return days > 0 ? `${days}-day streak` : null;
  }
  return null;
}

export function selectHomeQuote(input: HomeQuoteInput): HomeQuoteResult {
  const now = input.now ?? new Date();
  const category = resolveHomeQuoteCategory(input);
  const pool = HOME_QUOTES[category];
  const dayKey = toLocalDayKey(now);
  const index = pickQuoteIndex(category, dayKey, pool.length);
  const streakDays = getCurrentStreak(input.sessions, now);
  const title = interpolateQuote(pool[index] ?? pool[0] ?? "", streakDays);

  return {
    category,
    title,
    subtitle: buildSubtitle(category, input, now),
  };
}

export function shouldShowHomeQuoteCard(sessions: Session[]): boolean {
  return sessions.length > 0;
}
