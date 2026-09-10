import { Session } from "../types";
import { DAYS } from "../constants/planning";
import { getCalendarDayKey } from "./sessionHistory";

export type WeekDayCell = {
  day: (typeof DAYS)[number];
  label: string;
  dayKey: string;
  isToday: boolean;
  isComplete: boolean;
};

export function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function startOfWeekMonday(ref: Date): Date {
  const date = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const jsDay = date.getDay(); // 0 Sun .. 6 Sat
  const offset = jsDay === 0 ? -6 : 1 - jsDay;
  date.setDate(date.getDate() + offset);
  return date;
}

export function getWeekDayCells(
  ref: Date = new Date(),
  now: Date = new Date(),
): WeekDayCell[] {
  const monday = startOfWeekMonday(ref);
  const todayKey = toLocalDayKey(now);

  return DAYS.map((day, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    const dayKey = toLocalDayKey(date);
    return {
      day,
      label: day.charAt(0),
      dayKey,
      isToday: dayKey === todayKey,
      isComplete: false,
    };
  });
}

export function getCompletedDayKeysThisWeek(
  sessions: Session[],
  ref: Date = new Date(),
): Set<string> {
  const cells = getWeekDayCells(ref);
  const weekKeys = new Set(cells.map((cell) => cell.dayKey));
  const completed = new Set<string>();

  for (const session of sessions) {
    const key = getCalendarDayKey(session.date);
    if (weekKeys.has(key)) completed.add(key);
  }

  return completed;
}

export function buildWeekProgress(
  sessions: Session[],
  ref: Date = new Date(),
): { days: WeekDayCell[]; completedCount: number } {
  const completed = getCompletedDayKeysThisWeek(sessions, ref);
  const days = getWeekDayCells(ref).map((cell) => ({
    ...cell,
    isComplete: completed.has(cell.dayKey),
  }));

  return { days, completedCount: completed.size };
}

/** Compact streak label for the home header chip (e.g. 4W, 3D). */
export function formatStreakChip(streakDays: number): string {
  if (streakDays <= 0) return "0D";
  if (streakDays < 7) return `${streakDays}D`;
  return `${Math.floor(streakDays / 7)}W`;
}
