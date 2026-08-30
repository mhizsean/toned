import type { Session } from "../types";

export function shouldWatchSessionInactivity(
  session: Session | null | undefined,
): boolean {
  return Boolean(
    session &&
      session.timerStatus === "running" &&
      session.exercises.length > 0,
  );
}
