import { describe, it, expect } from "@jest/globals";
import {
  formatLastSessionSet,
  getLastExerciseSet,
} from "../lastExercisePerformance";
import { Session } from "../../types";

const sessions: Session[] = [
  {
    id: "newer",
    date: "2026-07-14T10:00:00.000Z",
    exercises: [
      {
        name: "Hip Thrust (Barbell)",
        sets: [
          { weight: 60, reps: 8 },
          { weight: 70, reps: 6 },
        ],
      },
    ],
  },
  {
    id: "older",
    date: "2026-07-10T10:00:00.000Z",
    exercises: [
      {
        name: "Hip Thrust (Barbell)",
        sets: [{ weight: 50, reps: 10 }],
      },
      {
        name: "Plank",
        sets: [{ weight: 0, reps: 45 }],
      },
    ],
  },
];

describe("getLastExerciseSet", () => {
  it("returns the last set from the most recent session", () => {
    expect(getLastExerciseSet(sessions, "Hip Thrust (Barbell)")).toEqual({
      weight: 70,
      reps: 6,
    });
  });

  it("falls back to earlier sessions when missing from the newest", () => {
    expect(getLastExerciseSet(sessions, "Plank")).toEqual({
      weight: 0,
      reps: 45,
    });
  });

  it("returns null when the exercise has never been logged", () => {
    expect(getLastExerciseSet(sessions, "Push-Up")).toBeNull();
  });
});

describe("formatLastSessionSet", () => {
  it("formats weighted sets with a reps label", () => {
    expect(formatLastSessionSet({ weight: 12, reps: 10 }, false)).toBe(
      "12kg × 10 reps",
    );
  });

  it("formats timed sets as duration", () => {
    expect(formatLastSessionSet({ weight: 0, reps: 60 }, true)).toBe("1m");
  });
});
