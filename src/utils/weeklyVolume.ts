import { DATE_LOCALE } from "../constants/storage";
import { Session } from "../types";
import { startOfWeekMonday, toLocalDayKey } from "./homeWeek";

export const WEEKLY_VOLUME_WEEKS = 8;

export type WeeklyVolumePoint = {
  weekStartKey: string;
  label: string;
  tick: string;
  kgVolume: number;
  sessionCount: number;
  isCurrent: boolean;
};

function sessionKgVolume(session: Session): number {
  let total = 0;
  for (const exercise of session.exercises) {
    for (const set of exercise.sets) {
      if (!Number.isFinite(set.weight) || !Number.isFinite(set.reps)) continue;
      if (set.weight > 0 && set.reps > 0) {
        total += set.weight * set.reps;
      }
    }
  }
  return total;
}

function formatWeekLabel(monday: Date, isCurrent: boolean): string {
  if (isCurrent) return "THIS WEEK";
  return monday
    .toLocaleDateString(DATE_LOCALE, { day: "numeric", month: "short" })
    .toUpperCase();
}

function formatWeekTick(weekStartKey: string, isCurrent: boolean): string {
  if (isCurrent) return "NOW";
  const parts = weekStartKey.split("-");
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!Number.isFinite(month) || !Number.isFinite(day)) return "";
  return `${day}/${month}`;
}

/** Monday-start weeks of loaded volume (kg × reps). Timed and 0kg sets are omitted. */
export function buildWeeklyVolume(
  sessions: Session[],
  weekCount: number = WEEKLY_VOLUME_WEEKS,
  now: Date = new Date(),
): WeeklyVolumePoint[] {
  const count = Math.max(1, weekCount);
  const thisMonday = startOfWeekMonday(now);
  const points: WeeklyVolumePoint[] = [];

  for (let i = count - 1; i >= 0; i -= 1) {
    const monday = new Date(thisMonday);
    monday.setDate(thisMonday.getDate() - i * 7);
    const weekStartKey = toLocalDayKey(monday);
    const isCurrent = i === 0;
    points.push({
      weekStartKey,
      label: formatWeekLabel(monday, isCurrent),
      tick: formatWeekTick(weekStartKey, isCurrent),
      kgVolume: 0,
      sessionCount: 0,
      isCurrent,
    });
  }

  const byKey = new Map(points.map((point) => [point.weekStartKey, point]));

  for (const session of sessions) {
    const parsed = new Date(session.date);
    if (Number.isNaN(parsed.getTime())) continue;
    const mondayKey = toLocalDayKey(startOfWeekMonday(parsed));
    const bucket = byKey.get(mondayKey);
    if (!bucket) continue;
    bucket.sessionCount += 1;
    bucket.kgVolume += sessionKgVolume(session);
  }

  return points;
}

export function formatKgVolume(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0 kg";
  if (n >= 1000) {
    const text = (n / 1000).toFixed(1).replace(/\.0$/, "");
    return `${text}k kg`;
  }
  return `${Math.round(n)} kg`;
}
