import { getWeekday } from "../constants/planning";
import type { ExerciseCategory } from "../data/exerciseTypes";
import type { DaySchedule, WeeklySchedule } from "../types";
import { isDoneForToday } from "../utils/todayWorkout";
import { addLocalDays, atLocalHour } from "./dateHelpers";
import { hasTrainingDaySetup } from "./endOfDayDecision";
import { MORNING_PLAN_HOUR } from "./constants";

export type MorningDecision =
  | { kind: "none" }
  | {
      kind: "at";
      fireAt: Date;
      dayType: "gym" | "home";
      focuses: ExerciseCategory[];
    };

export function decideMorningPlanReminder(input: {
  weeklySchedule: WeeklySchedule;
  sessions: Parameters<typeof isDoneForToday>[1];
  finishedForTodayDate: string | null | undefined;
  now?: Date;
}): MorningDecision {
  const now = input.now ?? new Date();
  const morningToday = atLocalHour(now, MORNING_PLAN_HOUR);
  const startOffset =
    now.getTime() >= morningToday.getTime() ||
    isDoneForToday(
      input.weeklySchedule[getWeekday(now)],
      input.sessions,
      input.finishedForTodayDate,
      now,
    )
      ? 1
      : 0;

  for (let offset = startOffset; offset <= 7; offset += 1) {
    const day = addLocalDays(now, offset);
    const plan = input.weeklySchedule[getWeekday(day)];
    if (!hasTrainingDaySetup(plan)) continue;
    if (
      offset === 0 &&
      isDoneForToday(plan, input.sessions, input.finishedForTodayDate, now)
    ) {
      continue;
    }
    return {
      kind: "at",
      fireAt: atLocalHour(day, MORNING_PLAN_HOUR),
      dayType: plan.type,
      focuses: plan.focuses,
    };
  }

  return { kind: "none" };
}

export function morningPlanCopy(plan: Pick<DaySchedule, "type" | "focuses">): {
  title: string;
  body: string;
} {
  const place = plan.type === "home" ? "home" : "gym";
  const focus = plan.focuses[0];
  return {
    title: "Today’s session",
    body: focus
      ? `${focus} is on the plan. Start today’s ${place} session.`
      : `Your ${place} day is set up. Open Toned to start.`,
  };
}
