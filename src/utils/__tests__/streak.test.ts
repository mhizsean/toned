import { describe, it, expect } from "@jest/globals";
import { Session } from "../../types";
import {
  formatStreakDisplay,
  getCurrentStreak,
  getWorkoutDayKeys,
  isStreakAtRisk,
} from "../streak";

function session(id: string, date: string): Session {
  return { id, date, exercises: [] };
}

describe("getWorkoutDayKeys", () => {
  it("returns unique days newest first", () => {
    expect(
      getWorkoutDayKeys([
        session("1", "2026-07-10T10:00:00"),
        session("2", "2026-07-12T10:00:00"),
        session("3", "2026-07-10T18:00:00"),
      ]),
    ).toEqual(["2026-07-12", "2026-07-10"]);
  });
});

describe("getCurrentStreak", () => {
  it("returns 0 when there are no sessions", () => {
    expect(getCurrentStreak([])).toBe(0);
  });

  it("returns 0 when the latest workout is older than yesterday", () => {
    expect(
      getCurrentStreak(
        [session("1", "2026-07-10T10:00:00")],
        new Date(2026, 6, 14),
      ),
    ).toBe(0);
  });

  it("counts consecutive days ending today", () => {
    expect(
      getCurrentStreak(
        [
          session("1", "2026-07-14T09:00:00"),
          session("2", "2026-07-13T09:00:00"),
          session("3", "2026-07-12T09:00:00"),
          session("4", "2026-07-10T09:00:00"),
        ],
        new Date(2026, 6, 14),
      ),
    ).toBe(3);
  });

  it("allows streak to continue from yesterday", () => {
    expect(
      getCurrentStreak(
        [
          session("1", "2026-07-13T09:00:00"),
          session("2", "2026-07-12T09:00:00"),
        ],
        new Date(2026, 6, 14),
      ),
    ).toBe(2);
  });
});

describe("isStreakAtRisk", () => {
  it("is at risk when the last workout was yesterday", () => {
    expect(
      isStreakAtRisk(
        [
          session("1", "2026-07-13T09:00:00"),
          session("2", "2026-07-12T09:00:00"),
        ],
        new Date(2026, 6, 14),
      ),
    ).toEqual({ atRisk: true, days: 2 });
  });

  it("is safe when they already trained today", () => {
    expect(
      isStreakAtRisk(
        [session("1", "2026-07-14T09:00:00")],
        new Date(2026, 6, 14),
      ),
    ).toEqual({ atRisk: false, days: 1 });
  });
});

describe("formatStreakDisplay", () => {
  it("encourages new users to start a streak", () => {
    expect(formatStreakDisplay(0)).toEqual({
      label: "START YOUR STREAK",
      detail: null,
      isEmpty: true,
    });
  });

  it("labels short streaks in days", () => {
    expect(formatStreakDisplay(4)).toEqual({
      label: "4-DAY STREAK",
      detail: null,
      isEmpty: false,
    });
  });

  it("labels longer streaks in weeks with day count", () => {
    expect(formatStreakDisplay(28)).toEqual({
      label: "4-WEEK STREAK",
      detail: "28 days",
      isEmpty: false,
    });
  });
});
