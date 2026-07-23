import { DaySchedule, Session, WeeklySchedule } from "../types";
import { isDayConfigured } from "../data/exerciseTypes";
import {
  getCompletedDayKeysThisWeek,
  getWeekDayCells,
  WeekDayCell,
} from "./homeWeek";

export type PlanDayStatus = "done" | "training" | "rest" | "unplanned";

export type PlanWeekDay = WeekDayCell & {
  status: PlanDayStatus;
};

export type PlanWeekLegend = {
  training: number;
  rest: number;
  unplanned: number;
};

export type PlanWeekStrip = {
  label: string;
  days: PlanWeekDay[];
  legend: PlanWeekLegend;
};

const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

/** Shift a reference date by whole weeks (negative = past). */
export function shiftWeek(ref: Date, weekOffset: number): Date {
  const date = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  date.setDate(date.getDate() + weekOffset * 7);
  return date;
}

/** ISO-8601 week number (weeks start Monday). */
export function getISOWeekNumber(ref: Date): number {
  const date = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const day = date.getDay() || 7;
  date.setDate(date.getDate() + 4 - day);
  const yearStart = new Date(date.getFullYear(), 0, 1);
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

/** Label like "WEEK 28 · JUL 2026" using the week's Monday for month/year. */
export function formatPlanWeekLabel(ref: Date = new Date()): string {
  const cells = getWeekDayCells(ref);
  const mondayKey = cells[0]?.dayKey ?? "";
  const [yearStr, monthStr] = mondayKey.split("-");
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;
  const week = getISOWeekNumber(ref);
  const month = MONTHS[monthIndex] ?? "JAN";
  return `WEEK ${week} · ${month} ${year}`;
}

export function getPlanDayStatus(
  schedule: DaySchedule | undefined,
  isComplete: boolean,
): PlanDayStatus {
  if (isComplete) return "done";
  if (!isDayConfigured(schedule)) return "unplanned";
  if (schedule!.type === "rest") return "rest";
  return "training";
}

export function buildPlanWeekStrip(
  sessions: Session[],
  weeklySchedule: WeeklySchedule,
  ref: Date = new Date(),
): PlanWeekStrip {
  const completed = getCompletedDayKeysThisWeek(sessions, ref);
  const days: PlanWeekDay[] = getWeekDayCells(ref).map((cell) => {
    const schedule = weeklySchedule[cell.day];
    const isComplete = completed.has(cell.dayKey);
    return {
      ...cell,
      isComplete,
      status: getPlanDayStatus(schedule, isComplete),
    };
  });

  const legend: PlanWeekLegend = { training: 0, rest: 0, unplanned: 0 };
  for (const day of days) {
    if (day.status === "unplanned") legend.unplanned += 1;
    else if (day.status === "rest") legend.rest += 1;
    else legend.training += 1; // training + done
  }

  return {
    label: formatPlanWeekLabel(ref),
    days,
    legend,
  };
}
