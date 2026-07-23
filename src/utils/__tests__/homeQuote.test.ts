import {
  describe,
  expect,
  it,
  beforeEach,
  afterEach,
  jest,
} from "@jest/globals";
import { Session } from "../../types";
import {
  daysSinceLastSession,
  hasNewPRToday,
  interpolateQuote,
  pickQuoteIndex,
  resolveHomeQuoteCategory,
  selectHomeQuote,
  shouldShowHomeQuoteCard,
} from "../homeQuote";

function session(
  id: string,
  date: string,
  exercises: Session["exercises"] = [
    { name: "Push-Up", sets: [{ weight: 0, reps: 10 }] },
  ],
): Session {
  return { id, date, exercises };
}

describe("pickQuoteIndex / interpolateQuote", () => {
  it("is stable for the same day and category", () => {
    expect(pickQuoteIndex("streak", "2026-07-15", 7)).toBe(
      pickQuoteIndex("streak", "2026-07-15", 7),
    );
  });

  it("fills streak placeholders", () => {
    expect(interpolateQuote("{n} days strong — don't stop now", 5)).toBe(
      "5 days strong — don't stop now",
    );
  });
});

describe("resolveHomeQuoteCategory", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 10, 0, 0));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("prioritizes an active session", () => {
    expect(
      resolveHomeQuoteCategory({
        sessions: [session("1", "2026-07-14T10:00:00")],
        activeSession: session("a", "2026-07-15T10:00:00", []),
        todayPlan: undefined,
        finishedForTodayDate: null,
      }),
    ).toBe("active");
  });

  it("uses afterFinish when done for today", () => {
    expect(
      resolveHomeQuoteCategory({
        sessions: [
          session("1", "2026-07-15T10:00:00", [
            { name: "Push-Up", sets: [{ weight: 0, reps: 12 }] },
          ]),
        ],
        activeSession: null,
        todayPlan: {
          type: "gym",
          focuses: ["Upper Body"],
          exercises: [{ name: "Push-Up" }],
        },
        finishedForTodayDate: "2026-07-15T18:00:00",
      }),
    ).toBe("afterFinish");
  });

  it("uses comeback after a long gap", () => {
    expect(
      resolveHomeQuoteCategory({
        sessions: [session("1", "2026-07-01T10:00:00")],
        activeSession: null,
        todayPlan: undefined,
        finishedForTodayDate: null,
      }),
    ).toBe("comeback");
  });

  it("uses rest on a rest day", () => {
    expect(
      resolveHomeQuoteCategory({
        sessions: [session("1", "2026-07-14T10:00:00")],
        activeSession: null,
        todayPlan: { type: "rest", focuses: [], exercises: [] },
        finishedForTodayDate: null,
      }),
    ).toBe("rest");
  });

  it("uses streak when consistent", () => {
    expect(
      resolveHomeQuoteCategory({
        sessions: [
          session("1", "2026-07-14T09:00:00"),
          session("2", "2026-07-13T09:00:00"),
          session("3", "2026-07-12T09:00:00"),
        ],
        activeSession: null,
        todayPlan: {
          type: "gym",
          focuses: ["Upper Body"],
          exercises: [{ name: "Push-Up" }],
        },
        finishedForTodayDate: null,
      }),
    ).toBe("streak");
  });

  it("uses newPR when a PR was set today and workout is not marked done", () => {
    expect(
      resolveHomeQuoteCategory({
        sessions: [
          session("1", "2026-07-14T09:00:00", [
            { name: "Hip Thrust (Barbell)", sets: [{ weight: 80, reps: 8 }] },
          ]),
          session("2", "2026-07-15T09:00:00", [
            { name: "Hip Thrust (Barbell)", sets: [{ weight: 100, reps: 8 }] },
          ]),
        ],
        activeSession: null,
        todayPlan: undefined,
        finishedForTodayDate: null,
      }),
    ).toBe("newPR");
  });
});

describe("selectHomeQuote / helpers", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 10, 0, 0));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("builds a title and subtitle for finished workouts", () => {
    const quote = selectHomeQuote({
      sessions: [
        session("1", "2026-07-15T10:00:00", [
          { name: "Push-Up", sets: [{ weight: 0, reps: 12 }] },
        ]),
      ],
      activeSession: null,
      todayPlan: {
        type: "gym",
        focuses: ["Upper Body"],
        exercises: [{ name: "Push-Up" }],
      },
      finishedForTodayDate: "2026-07-15T18:00:00",
    });

    expect(quote.category).toBe("afterFinish");
    expect(quote.title.length).toBeGreaterThan(0);
    expect(quote.subtitle).toContain("workout complete");
  });

  it("hides the top quote card for new users", () => {
    expect(shouldShowHomeQuoteCard([])).toBe(false);
    expect(shouldShowHomeQuoteCard([session("1", "2026-07-14T10:00:00")])).toBe(
      true,
    );
  });

  it("measures days since last session", () => {
    expect(daysSinceLastSession([session("1", "2026-07-01T10:00:00")])).toBe(
      14,
    );
  });

  it("detects a PR logged today", () => {
    expect(
      hasNewPRToday([
        session("1", "2026-07-15T10:00:00", [
          { name: "Bench Press (Barbell)", sets: [{ weight: 60, reps: 5 }] },
        ]),
      ]),
    ).toBe(true);
  });
});
