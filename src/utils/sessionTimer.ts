import { Session, SessionTimerStatus } from "../types";

export function getSessionElapsedMs(
  session: Pick<Session, "elapsedMs" | "timerStatus" | "startedAt">,
  now: number = Date.now(),
): number {
  const base = Number.isFinite(session.elapsedMs)
    ? Math.max(0, session.elapsedMs)
    : 0;

  if (session.timerStatus !== "running" || !session.startedAt) {
    return base;
  }

  const started = Date.parse(session.startedAt);
  if (!Number.isFinite(started)) return base;
  return base + Math.max(0, now - started);
}

export function withPausedTimer(
  session: Session,
  now: number = Date.now(),
): Session {
  return {
    ...session,
    elapsedMs: getSessionElapsedMs(session, now),
    timerStatus: "paused",
    pausedAt: new Date(now).toISOString(),
  };
}

export function withResumedTimer(
  session: Session,
  now: number = Date.now(),
): Session {
  const elapsedMs =
    session.timerStatus === "running"
      ? getSessionElapsedMs(session, now)
      : Math.max(0, session.elapsedMs || 0);

  return {
    ...session,
    elapsedMs,
    startedAt: new Date(now).toISOString(),
    timerStatus: "running",
    pausedAt: undefined,
  };
}

export function withStoppedTimer(
  session: Session,
  now: number = Date.now(),
): Session {
  return {
    ...session,
    elapsedMs: getSessionElapsedMs(session, now),
    timerStatus: "stopped" satisfies SessionTimerStatus,
  };
}

/** Normalize sessions loaded from storage that may predate timer fields. */
export function normalizeSessionTimer(session: Session): Session {
  const startedAt = session.startedAt || session.date;
  const elapsedMs = Number.isFinite(session.elapsedMs)
    ? Math.max(0, session.elapsedMs)
    : 0;
  const timerStatus: SessionTimerStatus =
    session.timerStatus === "running" ||
    session.timerStatus === "paused" ||
    session.timerStatus === "stopped"
      ? session.timerStatus
      : "paused";

  return {
    ...session,
    startedAt,
    elapsedMs,
    timerStatus,
  };
}
