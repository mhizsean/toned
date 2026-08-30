import { isStreakAtRisk } from "../utils/streak";
import type { Session } from "../types";
import {
  LATE_NUDGE_DELAY_MS,
  STREAK_RISK_HOUR,
  STREAK_RISK_LATEST_HOUR,
} from "./constants";
import { addLocalDays, atLocalHour } from "./dateHelpers";

export type StreakDecision =
  | { kind: "none" }
  | { kind: "at"; fireAt: Date; days: number };

export function decideStreakReminder(input: {
  sessions: Session[];
  now?: Date;
}): StreakDecision {
  const now = input.now ?? new Date();
  const { atRisk, days } = isStreakAtRisk(input.sessions, now);

  if (days <= 0) return { kind: "none" };

  const todayNine = atLocalHour(now, STREAK_RISK_HOUR);
  const latest = atLocalHour(now, STREAK_RISK_LATEST_HOUR);

  if (atRisk) {
    if (now.getTime() < todayNine.getTime()) {
      return { kind: "at", fireAt: todayNine, days };
    }
    if (now.getTime() < latest.getTime()) {
      return {
        kind: "at",
        fireAt: new Date(now.getTime() + LATE_NUDGE_DELAY_MS),
        days,
      };
    }
    return { kind: "none" };
  }

  return {
    kind: "at",
    fireAt: atLocalHour(addLocalDays(now, 1), STREAK_RISK_HOUR),
    days,
  };
}

export function streakRiskCopy(days: number): { title: string; body: string } {
  return {
    title: "Streak at risk",
    body:
      days === 1
        ? "Train today to keep your streak going."
        : `Your ${days}-day streak ends if you skip today.`,
  };
}
