import { describe, expect, it, beforeEach, afterEach, jest } from "@jest/globals";
import { Session } from "../../types";
import {
  buildWeeklyVolume,
  formatKgVolume,
} from "../weeklyVolume";

function session(
  id: string,
  date: string,
  exercises: Session["exercises"],
): Session {
  return { id, date, exercises };
}

describe("buildWeeklyVolume", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    // Wednesday 1 Jul 2026 — week starts Monday 29 Jun
    jest.setSystemTime(new Date(2026, 6, 1, 12, 0, 0));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("rolls loaded kg × reps into Monday-start weeks", () => {
    const weeks = buildWeeklyVolume(
      [
        session("1", "2026-07-01T10:00:00", [
          {
            name: "Hip Thrust (Barbell)",
            sets: [
              { weight: 100, reps: 5 },
              { weight: 80, reps: 8 },
            ],
          },
        ]),
        session("2", "2026-06-22T10:00:00", [
          { name: "Bench Press", sets: [{ weight: 60, reps: 10 }] },
        ]),
      ],
      4,
    );

    expect(weeks).toHaveLength(4);
    expect(weeks[3].isCurrent).toBe(true);
    expect(weeks[3].weekStartKey).toBe("2026-06-29");
    expect(weeks[3].kgVolume).toBe(100 * 5 + 80 * 8);
    expect(weeks[3].sessionCount).toBe(1);
    expect(weeks[2].weekStartKey).toBe("2026-06-22");
    expect(weeks[2].kgVolume).toBe(600);
    expect(weeks[0].kgVolume).toBe(0);
  });

  it("skips bodyweight and timed sets", () => {
    const weeks = buildWeeklyVolume(
      [
        session("1", "2026-07-01T10:00:00", [
          { name: "Push-Up", sets: [{ weight: 0, reps: 20 }] },
          { name: "Jump Rope", sets: [{ weight: 0, reps: 45 }] },
        ]),
      ],
      1,
    );

    expect(weeks[0].kgVolume).toBe(0);
    expect(weeks[0].sessionCount).toBe(1);
  });

  it("ignores sessions outside the window", () => {
    const weeks = buildWeeklyVolume(
      [
        session("old", "2026-01-01T10:00:00", [
          { name: "Bench Press", sets: [{ weight: 80, reps: 5 }] },
        ]),
      ],
      2,
    );

    expect(weeks.every((week) => week.kgVolume === 0)).toBe(true);
  });
});

describe("formatKgVolume", () => {
  it("formats zero, hundreds, and thousands", () => {
    expect(formatKgVolume(0)).toBe("0 kg");
    expect(formatKgVolume(999)).toBe("999 kg");
    expect(formatKgVolume(1000)).toBe("1k kg");
    expect(formatKgVolume(12400)).toBe("12.4k kg");
    expect(formatKgVolume(1500)).toBe("1.5k kg");
  });
});
