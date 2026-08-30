import { describe, expect, it } from "@jest/globals";
import type { Session } from "../../types";
import { decideStreakReminder } from "../streakDecision";

function session(date: string): Session {
  return { id: date, date, exercises: [] };
}

describe("decideStreakReminder", () => {
  it("schedules 9am when yesterday’s streak is still open", () => {
    const now = new Date(2026, 6, 14, 7, 0, 0);
    const decision = decideStreakReminder({
      sessions: [session("2026-07-13T09:00:00")],
      now,
    });
    expect(decision.kind).toBe("at");
    if (decision.kind === "at") {
      expect(decision.fireAt.getHours()).toBe(9);
      expect(decision.days).toBe(1);
    }
  });

  it("schedules tomorrow 9am after they train today", () => {
    const now = new Date(2026, 6, 14, 16, 0, 0);
    const decision = decideStreakReminder({
      sessions: [session("2026-07-14T09:00:00")],
      now,
    });
    expect(decision.kind).toBe("at");
    if (decision.kind === "at") {
      expect(decision.fireAt.getDate()).toBe(15);
      expect(decision.fireAt.getHours()).toBe(9);
    }
  });

  it("does nothing with no streak", () => {
    expect(
      decideStreakReminder({
        sessions: [],
        now: new Date(2026, 6, 14, 8, 0, 0),
      }).kind,
    ).toBe("none");
  });
});
