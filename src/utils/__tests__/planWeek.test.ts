import {
  describe,
  expect,
  it,
  beforeEach,
  afterEach,
  jest,
} from "@jest/globals";
import { Session, WeeklySchedule } from "../../types";
import {
  buildPlanWeekStrip,
  formatPlanDoneSummary,
  formatPlanWeekLabel,
  formatScheduleDayLabel,
  getISOWeekNumber,
  getPlanDayStatus,
  hasLoggedSetsForDay,
  isPlanDayComplete,
  shiftWeek,
} from "../planWeek";
import { getWeekDayCells } from "../homeWeek";

function session(
  id: string,
  date: string,
  exercises: Session["exercises"] = [],
): Session {
  return { id, date, exercises };
}

const SCHEDULE: WeeklySchedule = {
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

describe("formatScheduleDayLabel", () => {
  it("formats weekday date labels", () => {
    expect(formatScheduleDayLabel("2026-07-14")).toBe("TUE 14 Jul");
    expect(formatScheduleDayLabel("2026-07-13")).toBe("MON 13 Jul");
  });
});

describe("formatPlanDoneSummary", () => {
  it("builds a done stats line", () => {
    expect(
      formatPlanDoneSummary({
        exerciseCount: 3,
        setCount: 6,
        topWeight: 60,
        topTimedSeconds: null,
        allWeighted: true,
        allTimed: false,
        totalDurationMs: 38 * 60 * 1000,
      }),
    ).toBe("38 min · 6 sets · 60kg top");
  });

  it("falls back when there is no summary data", () => {
    expect(
      formatPlanDoneSummary({
        exerciseCount: 0,
        setCount: 0,
        topWeight: null,
        topTimedSeconds: null,
        allWeighted: false,
        allTimed: false,
        totalDurationMs: 0,
      }),
    ).toBe("Great work");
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

describe("hasLoggedSetsForDay / isPlanDayComplete", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 12, 0, 0)); // Wed
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("ignores empty sessions when checking logged sets", () => {
    expect(
      hasLoggedSetsForDay(
        [session("1", "2026-07-13T10:00:00")],
        "2026-07-13",
      ),
    ).toBe(false);
    expect(
      hasLoggedSetsForDay(
        [
          session("1", "2026-07-13T10:00:00", [
            { name: "Hip Thrust (Barbell)", sets: [{ weight: 60, reps: 8 }] },
          ]),
        ],
        "2026-07-13",
      ),
    ).toBe(true);
  });

  it("marks today done via finishedForTodayDate", () => {
    const sessions = [
      session("1", "2026-07-15T10:00:00", [
        { name: "Plank", sets: [{ weight: 0, reps: 30 }] },
      ]),
    ];

    expect(
      isPlanDayComplete(
        "2026-07-15",
        SCHEDULE.Wed,
        sessions,
        "2026-07-15T18:00:00",
      ),
    ).toBe(true);
  });

  it("does not mark today done from an empty session alone", () => {
    expect(
      isPlanDayComplete(
        "2026-07-15",
        SCHEDULE.Wed,
        [session("1", "2026-07-15T10:00:00")],
        null,
      ),
    ).toBe(false);
  });
});

describe("getWeekDayCells today marker", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 12, 0, 0)); // Wed
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("keeps real today when browsing another week", () => {
    const previousWeek = shiftWeek(new Date(), -1);
    const cells = getWeekDayCells(previousWeek);
    expect(cells.every((cell) => cell.isToday === false)).toBe(true);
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
    const strip = buildPlanWeekStrip(
      [
        session("1", "2026-07-13T10:00:00", [
          { name: "Hip Thrust (Barbell)", sets: [{ weight: 60, reps: 8 }] },
        ]),
      ],
      SCHEDULE,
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

  it("marks today done when finishedForTodayDate is set", () => {
    const strip = buildPlanWeekStrip(
      [
        session("1", "2026-07-15T10:00:00", [
          { name: "Plank", sets: [{ weight: 0, reps: 45 }] },
        ]),
      ],
      SCHEDULE,
      new Date(),
      "2026-07-15T18:00:00",
    );

    expect(strip.days[2].status).toBe("done");
    expect(strip.days[2].isToday).toBe(true);
  });
});
