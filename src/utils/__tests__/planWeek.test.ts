import { describe, expect, it, beforeEach, afterEach, jest } from "@jest/globals";
import { Session, WeeklySchedule } from "../../types";
import {
  buildPlanWeekStrip,
  formatPlanWeekLabel,
  getISOWeekNumber,
  getPlanDayStatus,
  shiftWeek,
} from "../planWeek";

function session(id: string, date: string): Session {
  return { id, date, exercises: [] };
}

describe("shiftWeek", () => {
  it("shifts by whole weeks", () => {
    const base = new Date(2026, 6, 15, 12, 0, 0); // Wed 15 Jul
    const prev = shiftWeek(base, -1);
    const next = shiftWeek(base, 1);
    expect(prev.getDate()).toBe(8);
    expect(next.getDate()).toBe(22);
  });
});

describe("getISOWeekNumber / formatPlanWeekLabel", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("formats the week label from Monday of the week", () => {
    // Tuesday 14 Jul 2026 → week starts Mon 13 Jul
    jest.setSystemTime(new Date(2026, 6, 14, 12, 0, 0));
    expect(getISOWeekNumber(new Date())).toBe(29);
    expect(formatPlanWeekLabel()).toBe("WEEK 29 · JUL 2026");
  });
});

describe("getPlanDayStatus", () => {
  it("prioritizes done, then schedule type", () => {
    expect(getPlanDayStatus(undefined, true)).toBe("done");
    expect(getPlanDayStatus(undefined, false)).toBe("unplanned");
    expect(
      getPlanDayStatus({ type: "rest", focuses: [], exercises: [] }, false),
    ).toBe("rest");
    expect(
      getPlanDayStatus(
        { type: "gym", focuses: ["Upper Body"], exercises: [] },
        false,
      ),
    ).toBe("training");
  });
});

describe("buildPlanWeekStrip", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    // Wednesday 15 Jul 2026
    jest.setSystemTime(new Date(2026, 6, 15, 12, 0, 0));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("builds day statuses and legend counts for the week", () => {
    const weeklySchedule: WeeklySchedule = {
      Mon: {
        type: "gym",
        focuses: ["Glutes & Legs"],
        exercises: [{ name: "Hip Thrust (Barbell)" }],
      },
      Tue: {
        type: "home",
        focuses: ["Upper Body"],
        exercises: [{ name: "Push-Up" }],
      },
      Wed: {
        type: "gym",
        focuses: ["Core & Posture"],
        exercises: [{ name: "Plank" }],
      },
      Thu: { type: "rest", focuses: [], exercises: [] },
      Sat: {
        type: "gym",
        focuses: ["Full Body"],
        exercises: [{ name: "Burpee" }],
      },
    };

    const strip = buildPlanWeekStrip(
      [session("1", "2026-07-13T10:00:00")],
      weeklySchedule,
    );

    expect(strip.label).toBe("WEEK 29 · JUL 2026");
    expect(strip.days.map((d) => d.status)).toEqual([
      "done", // Mon logged
      "training",
      "training",
      "rest",
      "unplanned",
      "training",
      "unplanned",
    ]);
    expect(strip.legend).toEqual({
      training: 4,
      rest: 1,
      unplanned: 2,
    });
    expect(strip.days[2].isToday).toBe(true);
  });
});
