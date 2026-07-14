import { describe, expect, it, beforeEach, afterEach, jest } from "@jest/globals";
import { Session } from "../../types";
import {
  buildWeekProgress,
  formatStreakChip,
  getWeekDayCells,
} from "../homeWeek";

function session(id: string, date: string): Session {
  return { id, date, exercises: [] };
}

describe("getWeekDayCells", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("builds Mon–Sun cells for the current week", () => {
    // Wednesday 1 Jul 2026
    jest.setSystemTime(new Date(2026, 6, 1, 12, 0, 0));
    const cells = getWeekDayCells();

    expect(cells.map((c) => c.day)).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ]);
    expect(cells[0].dayKey).toBe("2026-06-29");
    expect(cells[2].isToday).toBe(true);
    expect(cells[2].label).toBe("W");
  });
});

describe("buildWeekProgress", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 1, 12, 0, 0));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("marks completed workout days in the current week", () => {
    const { days, completedCount } = buildWeekProgress([
      session("1", "2026-06-29T10:00:00"),
      session("2", "2026-07-01T10:00:00"),
      session("3", "2026-06-20T10:00:00"),
    ]);

    expect(completedCount).toBe(2);
    expect(days[0].isComplete).toBe(true);
    expect(days[2].isComplete).toBe(true);
    expect(days[1].isComplete).toBe(false);
  });
});

describe("formatStreakChip", () => {
  it("formats day and week streaks", () => {
    expect(formatStreakChip(0)).toBe("0D");
    expect(formatStreakChip(4)).toBe("4D");
    expect(formatStreakChip(28)).toBe("4W");
  });
});
