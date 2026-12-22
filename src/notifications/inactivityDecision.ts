import type { Session } from "../types";
import { SESSION_INACTIVITY_MS, SESSION_PAUSED_MS } from "./constants";

export type SessionIdleReminder =
  | { kind: "none" }
  | { kind: "running"; fireAt: Date; anchor: string }
  | { kind: "paused"; fireAt: Date; anchor: string };

function parseTime(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function shouldWatchSessionInactivity(
  session: Session | null | undefined,
): boolean {
  return Boolean(
    session &&
      session.timerStatus === "running" &&
      session.exercises.length > 0,
  );
}

export function shouldWatchPausedSession(
  session: Session | null | undefined,
): boolean {
  return Boolean(
    session &&
      session.timerStatus === "paused" &&
      session.exercises.length > 0,
  );
}

export function decideSessionIdleReminder(
  session: Session | null | undefined,
): SessionIdleReminder {
  if (!session || session.exercises.length === 0) return { kind: "none" };

  if (shouldWatchSessionInactivity(session)) {
    const anchor =
      session.lastLoggedAt || session.startedAt || session.date;
    const anchorMs = parseTime(anchor);
    if (anchorMs == null) return { kind: "none" };
    return {
      kind: "running",
      anchor,
      fireAt: new Date(anchorMs + SESSION_INACTIVITY_MS),
    };
  }

  if (shouldWatchPausedSession(session)) {
    const anchor =
      session.pausedAt || session.startedAt || session.date;
    const anchorMs = parseTime(anchor);
    if (anchorMs == null) return { kind: "none" };
    return {
      kind: "paused",
      anchor,
      fireAt: new Date(anchorMs + SESSION_PAUSED_MS),
    };
  }

  return { kind: "none" };
}
