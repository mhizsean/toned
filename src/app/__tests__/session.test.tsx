import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import React from "react";
import { Alert } from "react-native";
import { render, screen, fireEvent, act } from "@testing-library/react-native";
import ActiveSessionView from "../../components/ActiveSessionView";
import { useWorkoutStore } from "../../store/workoutStore";
import { libraryItemsFromNames } from "../../types/library";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { confirmDestructive } from "../../utils/alerts";
import { Session } from "../../types";
import { useRestTimer } from "../../hooks/useRestTimer";
import { useProfileStore } from "../../store/profileStore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SIGNUP_NUDGE_STORAGE_KEY } from "../../utils/signupNudge";

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

jest.mock("expo-router", () => ({
  router: {
    replace: jest.fn(),
    push: jest.fn(),
  },
}));

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: ({ name }: { name: string }) =>
      React.createElement(Text, null, name),
  };
});

jest.mock("../../utils/alerts", () => ({
  confirmDestructive: jest.fn(),
  confirmDeleteCustomExercise: jest.fn(),
  promptSignIn: jest.fn(() => true),
}));

jest.mock("../../components/ExercisePicker", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return function MockExercisePicker() {
    return React.createElement(Text, null, "ExercisePicker");
  };
});

jest.mock("../../components/ExerciseInfoSheet", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return function MockExerciseInfoSheet() {
    return React.createElement(Text, null, "ExerciseInfoSheet");
  };
});

jest.mock("../../components/ExerciseInfoButton", () => {
  const React = require("react");
  const { Text, Pressable } = require("react-native");
  return function MockExerciseInfoButton({ onPress }: { onPress: () => void }) {
    return React.createElement(
      Pressable,
      { onPress },
      React.createElement(Text, null, "Info"),
    );
  };
});

jest.mock("../../components/RemoveButton", () => {
  const React = require("react");
  const { Text, Pressable } = require("react-native");
  return function MockRemoveButton({ onPress }: { onPress: () => void }) {
    return React.createElement(
      Pressable,
      { onPress, accessibilityLabel: "remove-set" },
      React.createElement(Text, null, "Remove"),
    );
  };
});

jest.mock("../../components/DurationPickerSheet", () => {
  const React = require("react");
  const { Text, Pressable } = require("react-native");
  return function MockDurationPickerSheet({
    visible,
    onConfirm,
  }: {
    visible: boolean;
    onConfirm: (seconds: number) => void;
  }) {
    if (!visible) return null;
    return React.createElement(
      Pressable,
      { onPress: () => onConfirm(60), accessibilityLabel: "confirm-duration" },
      React.createElement(Text, null, "DurationPicker"),
    );
  };
});

jest.mock("../../components/WeightPickerSheet", () => {
  const React = require("react");
  const { Text, Pressable } = require("react-native");
  return function MockWeightPickerSheet({
    visible,
    onConfirm,
  }: {
    visible: boolean;
    onConfirm: (weight: number) => void;
  }) {
    if (!visible) return null;
    return React.createElement(
      Pressable,
      { onPress: () => onConfirm(20), accessibilityLabel: "confirm-weight" },
      React.createElement(Text, null, "WeightPicker"),
    );
  };
});

jest.mock("../../hooks/useExerciseInfoSheet", () => ({
  useExerciseInfoSheet: () => ({
    exerciseName: null,
    openInfo: jest.fn(),
    closeInfo: jest.fn(),
  }),
}));

function SessionHarness() {
  const restTimer = useRestTimer();
  return <ActiveSessionView restTimer={restTimer} />;
}

function renderSession() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <SessionHarness />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

function setActiveSession(session: Session | null) {
  useWorkoutStore.setState({
    activeSession: session
      ? {
          startedAt: session.date,
          elapsedMs: 0,
          timerStatus: "running",
          ...session,
        }
      : null,
    sessionSheetOpen: session != null,
    libraryExercises: libraryItemsFromNames([
      "Push-Up",
      "Hip Thrust (Barbell)",
      "Plank",
    ]),
  });
}

function getAlertButtons(mock: jest.Mock) {
  return mock.mock.calls[mock.mock.calls.length - 1][2] as Array<{
    text: string;
    onPress?: () => void;
  }>;
}

describe("ActiveSessionView", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useProfileStore.setState({ isSignedIn: true, loaded: true, profile: null });
    useWorkoutStore.setState({
      sessions: [],
      activeSession: null,
      sessionSheetOpen: false,
      finishedForTodayDate: null,
      scheduleLoaded: false,
      libraryExercises: [],
      weeklySchedule: {},
    });
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
  });

  it("renders nothing when there is no active session", () => {
    setActiveSession(null);
    renderSession();
    expect(screen.queryByTestId("session-timer-header")).toBeNull();
  });

  it("renders session timer header and exercises", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [
        { name: "Push-Up", sets: [{ weight: 0, reps: 12 }] },
        { name: "Hip Thrust (Barbell)", sets: [] },
      ],
    });

    renderSession();

    expect(screen.getByText("LIVE SESSION")).toBeTruthy();
    expect(screen.getByTestId("session-sheet-header-drag")).toBeTruthy();
    expect(screen.getByTestId("session-timer-clock")).toBeTruthy();
    expect(screen.getByTestId("session-timer-toggle")).toBeTruthy();
    expect(screen.getByText("pause-circle")).toBeTruthy();
    expect(screen.getByText("DISCARD")).toBeTruthy();
    expect(screen.getByText("Push-Up")).toBeTruthy();
    expect(screen.getByText("Hip Thrust (Barbell)")).toBeTruthy();
    expect(screen.getByText("FINISH SESSION ✓")).toBeTruthy();
  });

  it("does not start the timer on a blank session", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [],
      timerStatus: "paused",
    });

    renderSession();

    expect(screen.getByText("LIVE SESSION")).toBeTruthy();
    expect(screen.getByText("00:00")).toBeTruthy();
    expect(screen.queryByTestId("session-timer-toggle")).toBeNull();
  });

  it("prompts to discard when finishing with no sets logged", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Push-Up", sets: [] }],
    });

    renderSession();
    fireEvent.press(screen.getByText("FINISH SESSION ✓"));

    expect(Alert.alert).toHaveBeenCalledWith(
      "Nothing logged yet",
      "You haven't recorded any sets. Discard this session instead?",
      expect.any(Array),
    );
  });

  it("discards the session when confirming empty finish", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Push-Up", sets: [] }],
    });

    renderSession();
    fireEvent.press(screen.getByText("FINISH SESSION ✓"));

    const discard = getAlertButtons(Alert.alert as jest.Mock).find(
      (b) => b.text === "Discard",
    );
    act(() => {
      discard?.onPress?.();
    });

    expect(useWorkoutStore.getState().activeSession).toBeNull();
    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(false);
  });

  it("asks how to leave when exercises are incomplete", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [
        { name: "Push-Up", sets: [{ weight: 0, reps: 12 }] },
        { name: "Hip Thrust (Barbell)", sets: [] },
      ],
    });

    renderSession();
    fireEvent.press(screen.getByText("FINISH SESSION ✓"));

    expect(Alert.alert).toHaveBeenCalledWith(
      "Leave session?",
      expect.stringContaining("Hip Thrust (Barbell)"),
      expect.any(Array),
    );
  });

  it("keeps the active session when continuing later", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [
        { name: "Push-Up", sets: [{ weight: 0, reps: 12 }] },
        { name: "Hip Thrust (Barbell)", sets: [] },
      ],
    });

    renderSession();
    fireEvent.press(screen.getByText("FINISH SESSION ✓"));

    const continueLater = getAlertButtons(Alert.alert as jest.Mock).find(
      (b) => b.text === "Continue later",
    );
    act(() => {
      continueLater?.onPress?.();
    });

    expect(useWorkoutStore.getState().activeSession).not.toBeNull();
    expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe("paused");
    expect(useWorkoutStore.getState().finishedForTodayDate).toBeNull();
    expect(useWorkoutStore.getState().sessions).toHaveLength(0);
    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(false);
  });

  it("does not auto-resume a paused timer when the session sheet is shown", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
      startedAt: "2026-06-17T10:00:00.000Z",
      elapsedMs: 15_000,
      timerStatus: "paused",
    });

    renderSession();

    expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe(
      "paused",
    );
    expect(screen.getByText("PAUSED")).toBeTruthy();
    expect(screen.getByText("play-circle")).toBeTruthy();
  });

  it("pauses and resumes the timer from the header control", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
    });

    renderSession();
    fireEvent.press(screen.getByTestId("session-timer-toggle"));

    expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe(
      "paused",
    );
    expect(screen.getByText("PAUSED")).toBeTruthy();

    fireEvent.press(screen.getByTestId("session-timer-toggle"));

    expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe(
      "running",
    );
    expect(screen.getByText("LIVE SESSION")).toBeTruthy();
  });

  it("finishes and navigates home when finishing for today with partial progress", async () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [
        { name: "Push-Up", sets: [{ weight: 0, reps: 12 }] },
        { name: "Hip Thrust (Barbell)", sets: [] },
      ],
    });

    renderSession();
    fireEvent.press(screen.getByText("FINISH SESSION ✓"));

    const finish = getAlertButtons(Alert.alert as jest.Mock).find(
      (b) => b.text === "Save session",
    );
    await act(async () => {
      await finish?.onPress?.();
    });

    expect(useWorkoutStore.getState().activeSession).toBeNull();
    expect(useWorkoutStore.getState().finishedForTodayDate).not.toBeNull();
    expect(useWorkoutStore.getState().sessions).toHaveLength(1);
    expect(useWorkoutStore.getState().sessions[0].exercises).toEqual([
      { name: "Push-Up", sets: [{ weight: 0, reps: 12 }] },
    ]);
    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(false);
  });

  it("asks how to leave when all exercises have sets", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
    });

    renderSession();
    fireEvent.press(screen.getByText("FINISH SESSION ✓"));

    expect(Alert.alert).toHaveBeenCalledWith(
      "Leave session?",
      expect.stringContaining("Continue later"),
      expect.any(Array),
    );
  });

  it("saves the session after choosing save session", async () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
    });

    renderSession();
    fireEvent.press(screen.getByText("FINISH SESSION ✓"));

    const finish = getAlertButtons(Alert.alert as jest.Mock).find(
      (b) => b.text === "Save session",
    );
    await act(async () => {
      await finish?.onPress?.();
    });

    expect(useWorkoutStore.getState().sessions).toHaveLength(1);
    expect(useWorkoutStore.getState().activeSession).toBeNull();
    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(false);
  });

  it("offers signup after a guest saves their first session", async () => {
    await AsyncStorage.removeItem(SIGNUP_NUDGE_STORAGE_KEY);
    useProfileStore.setState({ isSignedIn: false, loaded: true, profile: null });
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
    });

    renderSession();
    fireEvent.press(screen.getByText("FINISH SESSION ✓"));
    const finish = getAlertButtons(Alert.alert as jest.Mock).find(
      (b) => b.text === "Save session",
    );
    await act(async () => {
      await finish?.onPress?.();
    });

    expect(Alert.alert).toHaveBeenCalledWith(
      "Save your progress?",
      expect.stringContaining("free account"),
      expect.any(Array),
    );
  });

  it("keeps the active session when continuing later with a complete workout", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
    });

    renderSession();
    fireEvent.press(screen.getByText("FINISH SESSION ✓"));

    const continueLater = getAlertButtons(Alert.alert as jest.Mock).find(
      (b) => b.text === "Continue later",
    );
    act(() => {
      continueLater?.onPress?.();
    });

    expect(useWorkoutStore.getState().activeSession).not.toBeNull();
    expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe("paused");
    expect(useWorkoutStore.getState().finishedForTodayDate).toBeNull();
    expect(useWorkoutStore.getState().sessions).toHaveLength(0);
    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(false);
  });

  it("opens discard confirmation from the header", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
    });

    renderSession();
    fireEvent.press(screen.getByText("DISCARD"));

    expect(confirmDestructive).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Discard Session",
        confirmLabel: "Discard",
      }),
    );
  });

  it("shows logged set details when an exercise is expanded", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
    });

    renderSession();
    fireEvent.press(screen.getByText("Push-Up"));

    expect(screen.getByText("0")).toBeTruthy();
    expect(screen.getByText("12")).toBeTruthy();
  });

  it("does not add a set when inputs are incomplete", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Hip Thrust (Barbell)", sets: [] }],
    });

    renderSession();
    fireEvent.press(screen.getByText("Hip Thrust (Barbell)"));

    const kgInput = screen.getByLabelText("kg");
    const repsInput = screen.getByLabelText("reps");

    fireEvent.changeText(kgInput, ".");
    fireEvent.changeText(repsInput, "5");
    fireEvent.press(screen.getByText("LOG WORKOUT"));

    expect(useWorkoutStore.getState().activeSession?.exercises[0].sets).toEqual(
      [],
    );
  });

  it("does not add a set when reps are zero", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Bulgarian Split Squat", sets: [] }],
    });

    renderSession();
    fireEvent.press(screen.getByText("Bulgarian Split Squat"));

    fireEvent.changeText(screen.getByLabelText("kg"), "20");
    fireEvent.changeText(screen.getByTestId("set-reps-0"), "0");
    fireEvent.press(screen.getByText("LOG WORKOUT"));

    expect(useWorkoutStore.getState().activeSession?.exercises[0].sets).toEqual(
      [],
    );
  });

  it("logs timed sets from the duration picker", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Plank", sets: [] }],
    });

    renderSession();
    fireEvent.press(screen.getByText("Plank"));
    fireEvent.press(screen.getByLabelText("add time"));
    fireEvent.press(screen.getByLabelText("confirm-duration"));
    fireEvent.press(screen.getByText("LOG WORKOUT"));

    expect(useWorkoutStore.getState().activeSession?.exercises[0].sets).toEqual(
      [{ weight: 0, reps: 60 }],
    );
  });

  it("logs weighted sets from the weight picker", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Hip Thrust (Barbell)", sets: [] }],
    });

    renderSession();
    fireEvent.press(screen.getByText("Hip Thrust (Barbell)"));
    fireEvent.press(screen.getByLabelText("Pick weight"));
    fireEvent.press(screen.getByLabelText("confirm-weight"));
    fireEvent.changeText(screen.getByLabelText("reps"), "8");
    fireEvent.press(screen.getByText("LOG WORKOUT"));

    expect(useWorkoutStore.getState().activeSession?.exercises[0].sets).toEqual(
      [{ weight: 20, reps: 8 }],
    );
  });

  it("still logs weighted sets when weight is typed manually", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Hip Thrust (Barbell)", sets: [] }],
    });

    renderSession();
    fireEvent.press(screen.getByText("Hip Thrust (Barbell)"));
    fireEvent.changeText(screen.getByLabelText("kg"), "22.5");
    fireEvent.changeText(screen.getByLabelText("reps"), "6");
    fireEvent.press(screen.getByText("LOG WORKOUT"));

    expect(useWorkoutStore.getState().activeSession?.exercises[0].sets).toEqual(
      [{ weight: 22.5, reps: 6 }],
    );
  });

  it("shows last session performance above the set table", () => {
    useWorkoutStore.setState({
      sessions: [
        {
          id: "past",
          date: "2026-07-10T10:00:00.000Z",
          exercises: [
            {
              name: "Hip Thrust (Barbell)",
              sets: [{ weight: 12, reps: 10 }],
            },
          ],
        },
      ],
    });
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Hip Thrust (Barbell)", sets: [] }],
    });

    renderSession();
    fireEvent.press(screen.getByText("Hip Thrust (Barbell)"));

    expect(screen.getByTestId("last-session-0")).toBeTruthy();
    expect(screen.getByText(/LAST SESSION/)).toBeTruthy();
    expect(screen.getByText(/12kg × 10 reps/)).toBeTruthy();
    expect(screen.getByLabelText("kg").props.placeholder).toBe("—");
    expect(screen.getByLabelText("reps").props.placeholder).toBe("—");

    fireEvent.press(screen.getByLabelText("log-set-check-0"));
    expect(useWorkoutStore.getState().activeSession?.exercises[0].sets).toEqual(
      [],
    );
  });

  it("shows a missing-media message when the expanded exercise has no gif", () => {
    setActiveSession({
      id: "1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [
        { name: "Sumo Squat (Dumbbell)", sets: [] },
        { name: "Lat Pulldown (Cable)", sets: [] },
      ],
    });

    renderSession();

    fireEvent.press(screen.getByText("Sumo Squat (Dumbbell)"));
    expect(screen.getByTestId("exercise-illustration")).toBeTruthy();
    expect(screen.getByText("No image/gif found")).toBeTruthy();

    fireEvent.changeText(screen.getByLabelText("kg"), "16");
    fireEvent.changeText(screen.getByLabelText("reps"), "10");
    fireEvent.press(screen.getByText("LOG WORKOUT"));

    expect(useWorkoutStore.getState().activeSession?.exercises[0].sets).toEqual(
      [{ weight: 16, reps: 10 }],
    );
  });
});
