import { describe, expect, it } from "@jest/globals";
import { decideWeeklyPlanReminder } from "../weeklyPlanDecision";

describe("decideWeeklyPlanReminder", () => {
  it("schedules Sunday 7pm when the week has no plan", () => {
    const now = new Date(2026, 7, 26, 12, 0, 0); // Wednesday
    const decision = decideWeeklyPlanReminder({
      weeklySchedule: {},
      now,
    });
    expect(decision.kind).toBe("at");
    if (decision.kind === "at") {
      expect(decision.fireAt.getDay()).toBe(0);
      expect(decision.fireAt.getHours()).toBe(19);
    }
  });

  it("cancels when any day is already set up", () => {
    expect(
      decideWeeklyPlanReminder({
        weeklySchedule: {
          Mon: { type: "gym", focuses: ["Upper Body"], exercises: [] },
        },
        now: new Date(2026, 7, 26, 12, 0, 0),
      }).kind,
    ).toBe("none");
  });

  it("treats a rest-only week as planned", () => {
    expect(
      decideWeeklyPlanReminder({
        weeklySchedule: {
          Sun: { type: "rest", focuses: [], exercises: [] },
        },
        now: new Date(2026, 7, 30, 12, 0, 0),
      }).kind,
    ).toBe("none");
  });
});
