import { describe, expect, it } from "@jest/globals";
import type { DaySchedule, Session } from "../../types";
import {
  decideEndOfDayReminder,
  hasTrainingDaySetup,
} from "../endOfDayDecision";

const gymDay: DaySchedule = {
  type: "gym",
  focuses: ["Upper Body"],
  exercises: [{ name: "Bench Press" }],
};

const restDay: DaySchedule = {
  type: "rest",
  focuses: [],
  exercises: [],
};

const emptyGym: DaySchedule = {
  type: "gym",
  focuses: [],
  exercises: [],
};

function sessionOn(iso: string): Session {
  return {
    id: "s1",
    date: iso,
    exercises: [{ name: "Bench Press", sets: [{ weight: 40, reps: 8 }] }],
    timerStatus: "stopped",
  };
}

describe("hasTrainingDaySetup", () => {
  it("is true for gym or home days with a focus", () => {
    expect(hasTrainingDaySetup(gymDay)).toBe(true);
    expect(
      hasTrainingDaySetup({
        type: "home",
        focuses: ["Glutes & Legs"],
        exercises: [],
      }),
    ).toBe(true);
  });

  it("is false for rest, blank, or unfocused days", () => {
    expect(hasTrainingDaySetup(undefined)).toBe(false);
    expect(hasTrainingDaySetup(restDay)).toBe(false);
    expect(hasTrainingDaySetup(emptyGym)).toBe(false);
  });
});

describe("decideEndOfDayReminder", () => {
  it("schedules 7:30pm when the training day is still open", () => {
    const now = new Date(2026, 7, 30, 14, 0, 0);
    const decision = decideEndOfDayReminder({
      todayPlan: gymDay,
      sessions: [],
      finishedForTodayDate: null,
      now,
    });
    expect(decision.kind).toBe("at");
    if (decision.kind === "at") {
      expect(decision.fireAt.getHours()).toBe(19);
      expect(decision.fireAt.getMinutes()).toBe(30);
      expect(decision.dayType).toBe("gym");
    }
  });

  it("nudges 15 minutes later if it is already evening", () => {
    const now = new Date(2026, 7, 30, 19, 40, 0);
    const decision = decideEndOfDayReminder({
      todayPlan: gymDay,
      sessions: [],
      finishedForTodayDate: null,
      now,
    });
    expect(decision.kind).toBe("at");
    if (decision.kind === "at") {
      expect(decision.fireAt.getTime()).toBe(now.getTime() + 15 * 60 * 1000);
    }
  });

  it("does not nudge after 10:30pm", () => {
    const now = new Date(2026, 7, 30, 22, 45, 0);
    expect(
      decideEndOfDayReminder({
        todayPlan: gymDay,
        sessions: [],
        finishedForTodayDate: null,
        now,
      }).kind,
    ).toBe("none");
  });

  it("cancels when the workout is already done", () => {
    const now = new Date(2026, 7, 30, 16, 0, 0);
    const decision = decideEndOfDayReminder({
      todayPlan: gymDay,
      sessions: [sessionOn(now.toISOString())],
      finishedForTodayDate: now.toISOString(),
      now,
    });
    expect(decision.kind).toBe("none");
  });

  it("does not schedule on rest days", () => {
    const now = new Date(2026, 7, 30, 16, 0, 0);
    expect(
      decideEndOfDayReminder({
        todayPlan: restDay,
        sessions: [],
        finishedForTodayDate: null,
        now,
      }).kind,
    ).toBe("none");
  });
});
