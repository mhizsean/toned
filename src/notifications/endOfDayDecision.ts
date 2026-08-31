import { isDayConfigured } from "../data/exerciseTypes";
import type { DaySchedule, Session } from "../types";
import { isDoneForToday } from "../utils/todayWorkout";
import {
  END_OF_DAY_HOUR,
  END_OF_DAY_MINUTE,
  LATE_NUDGE_DELAY_MS,
  LATEST_NUDGE_HOUR,
  LATEST_NUDGE_MINUTE,
} from "./constants";

export function hasTrainingDaySetup(
  plan: DaySchedule | undefined | null,
): plan is DaySchedule {
  if (!plan || plan.type === "rest") return false;
  return isDayConfigured(plan);
}

export type EndOfDayDecision =
  | { kind: "none" }
  | { kind: "at"; fireAt: Date; dayType: "gym" | "home" };

export function decideEndOfDayReminder(input: {
  todayPlan: DaySchedule | undefined;
  sessions: Session[];
  finishedForTodayDate: string | null | undefined;
  now?: Date;
}): EndOfDayDecision {
  const now = input.now ?? new Date();
  if (!hasTrainingDaySetup(input.todayPlan)) {
    return { kind: "none" };
  }
  if (
    isDoneForToday(
      input.todayPlan,
      input.sessions,
      input.finishedForTodayDate,
      now,
    )
  ) {
    return { kind: "none" };
  }

  const target = new Date(now);
  target.setHours(END_OF_DAY_HOUR, END_OF_DAY_MINUTE, 0, 0);

  const latest = new Date(now);
  latest.setHours(LATEST_NUDGE_HOUR, LATEST_NUDGE_MINUTE, 0, 0);

  if (now.getTime() < target.getTime()) {
    return { kind: "at", fireAt: target, dayType: input.todayPlan.type };
  }
  if (now.getTime() >= latest.getTime()) {
    return { kind: "none" };
  }

  return {
    kind: "at",
    fireAt: new Date(now.getTime() + LATE_NUDGE_DELAY_MS),
    dayType: input.todayPlan.type,
  };
}

export function endOfDayCopy(dayType: "gym" | "home"): {
  title: string;
  body: string;
} {
  const place = dayType === "home" ? "home" : "gym";
  return {
    title: "Still time to train",
    body: `Your ${place} day is almost over. Finish today’s workout.`,
  };
}
