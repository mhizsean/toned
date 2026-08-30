import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import { Alert } from "react-native";
import { beginSession, REPLACE_ACTIVE_SESSION_TITLE } from "../beginSession";
import { useWorkoutStore } from "../../store/workoutStore";

function getAlertButtons(mock: jest.Mock) {
  return mock.mock.calls[mock.mock.calls.length - 1][2] as Array<{
    text: string;
    onPress?: () => void;
  }>;
}

describe("beginSession", () => {
  beforeEach(() => {
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
    useWorkoutStore.setState({
      activeSession: null,
      sessionSheetOpen: false,
    });
  });

  it("starts immediately when no session is in progress", async () => {
    await beginSession([{ name: "Push-Up", sets: [] }]);

    expect(Alert.alert).not.toHaveBeenCalled();
    expect(useWorkoutStore.getState().activeSession?.exercises).toEqual([
      { name: "Push-Up", sets: [] },
    ]);
    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(true);
  });

  it("warns before replacing an in-progress session", async () => {
    useWorkoutStore.setState({
      activeSession: {
        id: "current",
        date: "2026-06-17T10:00:00.000Z",
        exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 8 }] }],
        startedAt: "2026-06-17T10:00:00.000Z",
        elapsedMs: 0,
        timerStatus: "running",
      },
      sessionSheetOpen: false,
    });

    await beginSession([{ name: "Squat", sets: [] }]);

    expect(Alert.alert).toHaveBeenCalledWith(
      REPLACE_ACTIVE_SESSION_TITLE,
      expect.stringContaining("discards the current session"),
      expect.any(Array),
    );
    expect(useWorkoutStore.getState().activeSession?.id).toBe("current");
  });

  it("replaces the current session after confirming start new", async () => {
    useWorkoutStore.setState({
      activeSession: {
        id: "current",
        date: "2026-06-17T10:00:00.000Z",
        exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 8 }] }],
        startedAt: "2026-06-17T10:00:00.000Z",
        elapsedMs: 0,
        timerStatus: "running",
      },
      sessionSheetOpen: false,
    });

    await beginSession([{ name: "Squat", sets: [] }]);
    const startNew = getAlertButtons(Alert.alert as jest.Mock).find(
      (b) => b.text === "Start new",
    );
    await startNew?.onPress?.();
    await Promise.resolve();

    expect(useWorkoutStore.getState().activeSession?.id).not.toBe("current");
    expect(useWorkoutStore.getState().activeSession?.exercises).toEqual([
      { name: "Squat", sets: [] },
    ]);
    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(true);
  });

  it("reopens the current session when resume is chosen", async () => {
    useWorkoutStore.setState({
      activeSession: {
        id: "current",
        date: "2026-06-17T10:00:00.000Z",
        exercises: [{ name: "Push-Up", sets: [] }],
        startedAt: "2026-06-17T10:00:00.000Z",
        elapsedMs: 0,
        timerStatus: "paused",
      },
      sessionSheetOpen: false,
    });

    await beginSession();
    const resume = getAlertButtons(Alert.alert as jest.Mock).find(
      (b) => b.text === "Resume current",
    );
    resume?.onPress?.();

    expect(useWorkoutStore.getState().activeSession?.id).toBe("current");
    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(true);
  });
});
