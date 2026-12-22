import { describe, expect, it } from "@jest/globals";
import type { Session } from "../../types";
import {
  decideSessionIdleReminder,
  shouldWatchPausedSession,
  shouldWatchSessionInactivity,
} from "../inactivityDecision";

const running: Session = {
  id: "live",
  date: "2026-12-22T10:00:00.000Z",
  startedAt: "2026-12-22T10:00:00.000Z",
  exercises: [{ name: "Squat", sets: [] }],
  timerStatus: "running",
};

describe("shouldWatchSessionInactivity", () => {
  it("watches a running session that has exercises", () => {
    expect(shouldWatchSessionInactivity(running)).toBe(true);
  });

  it("ignores paused, stopped, blank, or missing sessions", () => {
    expect(shouldWatchSessionInactivity(null)).toBe(false);
    expect(
      shouldWatchSessionInactivity({ ...running, timerStatus: "paused" }),
    ).toBe(false);
    expect(
      shouldWatchSessionInactivity({ ...running, timerStatus: "stopped" }),
    ).toBe(false);
    expect(
      shouldWatchSessionInactivity({ ...running, exercises: [] }),
    ).toBe(false);
  });
});

describe("decideSessionIdleReminder", () => {
  it("fires 15 minutes after the last logged set", () => {
    const decision = decideSessionIdleReminder({
      ...running,
      lastLoggedAt: "2026-12-22T10:05:00.000Z",
    });
    expect(decision).toEqual({
      kind: "running",
      anchor: "2026-12-22T10:05:00.000Z",
      fireAt: new Date("2026-12-22T10:20:00.000Z"),
    });
  });

  it("fires 30 minutes after the session was paused", () => {
    const paused = {
      ...running,
      timerStatus: "paused" as const,
      pausedAt: "2026-12-22T10:10:00.000Z",
    };
    expect(shouldWatchPausedSession(paused)).toBe(true);
    expect(decideSessionIdleReminder(paused)).toEqual({
      kind: "paused",
      anchor: "2026-12-22T10:10:00.000Z",
      fireAt: new Date("2026-12-22T10:40:00.000Z"),
    });
  });
});
