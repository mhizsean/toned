import { describe, expect, it } from "@jest/globals";
import type { WeeklySchedule } from "../../types";
import { decideMorningPlanReminder } from "../morningDecision";

const schedule: WeeklySchedule = {
  Mon: { type: "gym", focuses: ["Upper Body"], exercises: [] },
  Wed: { type: "home", focuses: ["Glutes & Legs"], exercises: [] },
  Sun: { type: "rest", focuses: [], exercises: [] },
};

describe("decideMorningPlanReminder", () => {
  it("schedules 8am today when a training day is still ahead", () => {
    const now = new Date(2026, 7, 31, 6, 30, 0); // Monday
    const decision = decideMorningPlanReminder({
      weeklySchedule: schedule,
      sessions: [],
      finishedForTodayDate: null,
      now,
    });
    expect(decision.kind).toBe("at");
    if (decision.kind === "at") {
      expect(decision.fireAt.getHours()).toBe(8);
      expect(decision.fireAt.getDate()).toBe(31);
      expect(decision.dayType).toBe("gym");
    }
  });

  it("skips to the next training morning after 8am", () => {
    const now = new Date(2026, 7, 31, 10, 0, 0); // Monday after 8
    const decision = decideMorningPlanReminder({
      weeklySchedule: schedule,
      sessions: [],
      finishedForTodayDate: null,
      now,
    });
    expect(decision.kind).toBe("at");
    if (decision.kind === "at") {
      expect(decision.dayType).toBe("home");
      expect(decision.fireAt.getDate()).toBe(2); // Wednesday Sept 2
      expect(decision.fireAt.getHours()).toBe(8);
    }
  });

  it("does not schedule when no training days exist", () => {
    expect(
      decideMorningPlanReminder({
        weeklySchedule: {
          Sun: { type: "rest", focuses: [], exercises: [] },
        },
        sessions: [],
        finishedForTodayDate: null,
        now: new Date(2026, 7, 30, 7, 0, 0),
      }).kind,
    ).toBe("none");
  });
});
