import { describe, expect, it } from "@jest/globals";
import type { Session } from "../../types";
import { shouldWatchSessionInactivity } from "../inactivityDecision";

const running: Session = {
  id: "live",
  date: new Date().toISOString(),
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
