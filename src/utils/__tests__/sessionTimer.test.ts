import { describe, it, expect } from "@jest/globals";
import {
  getSessionElapsedMs,
  normalizeSessionTimer,
  withPausedTimer,
  withResumedTimer,
  withStoppedTimer,
} from "../sessionTimer";
import { Session } from "../../types";

const base: Session = {
  id: "1",
  date: "2026-07-14T10:00:00.000Z",
  exercises: [],
  startedAt: "2026-07-14T10:00:00.000Z",
  elapsedMs: 5000,
  timerStatus: "running",
};

describe("getSessionElapsedMs", () => {
  it("adds live segment when running", () => {
    const now = Date.parse("2026-07-14T10:00:10.000Z");
    expect(getSessionElapsedMs(base, now)).toBe(15000);
  });

  it("returns frozen elapsed when paused", () => {
    expect(
      getSessionElapsedMs(
        { ...base, timerStatus: "paused", elapsedMs: 12000 },
        Date.parse("2026-07-14T10:05:00.000Z"),
      ),
    ).toBe(12000);
  });
});

describe("timer transitions", () => {
  it("pauses by freezing elapsed", () => {
    const now = Date.parse("2026-07-14T10:00:10.000Z");
    const paused = withPausedTimer(base, now);
    expect(paused.timerStatus).toBe("paused");
    expect(paused.elapsedMs).toBe(15000);
    expect(paused.pausedAt).toBe("2026-07-14T10:00:10.000Z");
  });

  it("resumes from paused without double-counting", () => {
    const paused = {
      ...base,
      timerStatus: "paused" as const,
      elapsedMs: 15000,
    };
    const now = Date.parse("2026-07-14T10:05:00.000Z");
    const resumed = withResumedTimer(paused, now);
    expect(resumed.timerStatus).toBe("running");
    expect(resumed.elapsedMs).toBe(15000);
    expect(resumed.startedAt).toBe("2026-07-14T10:05:00.000Z");
  });

  it("stops with final elapsed", () => {
    const now = Date.parse("2026-07-14T10:00:10.000Z");
    const stopped = withStoppedTimer(base, now);
    expect(stopped.timerStatus).toBe("stopped");
    expect(stopped.elapsedMs).toBe(15000);
  });
});

describe("normalizeSessionTimer", () => {
  it("fills missing timer fields for legacy sessions", () => {
    const normalized = normalizeSessionTimer({
      id: "legacy",
      date: "2026-07-14T10:00:00.000Z",
      exercises: [],
    });
    expect(normalized.startedAt).toBe("2026-07-14T10:00:00.000Z");
    expect(normalized.elapsedMs).toBe(0);
    expect(normalized.timerStatus).toBe("paused");
  });
});
