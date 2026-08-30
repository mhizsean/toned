import { isDayConfigured } from "../data/exerciseTypes";
import type { WeeklySchedule } from "../types";
import {
  LATE_NUDGE_DELAY_MS,
  WEEKLY_PLAN_HOUR,
  WEEKLY_PLAN_LATEST_HOUR,
  WEEKLY_PLAN_LATEST_MINUTE,
} from "./constants";
import { addLocalDays, atLocalHour, nextSunday } from "./dateHelpers";

export function hasAnyWeekPlan(schedule: WeeklySchedule): boolean {
  return Object.values(schedule).some((day) => isDayConfigured(day));
}

export type WeeklyPlanDecision = { kind: "none" } | { kind: "at"; fireAt: Date };

export function decideWeeklyPlanReminder(input: {
  weeklySchedule: WeeklySchedule;
  now?: Date;
}): WeeklyPlanDecision {
  const now = input.now ?? new Date();
  if (hasAnyWeekPlan(input.weeklySchedule)) return { kind: "none" };

  const sunday = nextSunday(now);
  const target = atLocalHour(sunday, WEEKLY_PLAN_HOUR);
  const latest = atLocalHour(
    sunday,
    WEEKLY_PLAN_LATEST_HOUR,
    WEEKLY_PLAN_LATEST_MINUTE,
  );

  if (now.getTime() < target.getTime()) {
    return { kind: "at", fireAt: target };
  }
  if (now.getDay() === 0 && now.getTime() < latest.getTime()) {
    return { kind: "at", fireAt: new Date(now.getTime() + LATE_NUDGE_DELAY_MS) };
  }
  if (now.getDay() === 0) {
    return {
      kind: "at",
      fireAt: atLocalHour(addLocalDays(sunday, 7), WEEKLY_PLAN_HOUR),
    };
  }
  return { kind: "none" };
}

export function weeklyPlanCopy(): { title: string; body: string } {
  return {
    title: "Plan your week",
    body: "Set up your training days so next week is ready.",
  };
}
