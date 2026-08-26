import {
  describe,
  it,
  expect,
  beforeEach,
  jest,
} from "@jest/globals";
import React from "react";
import { Alert } from "react-native";
import { render, screen, fireEvent, act } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import DaySetupScreen from "../day-setup";
import { useWorkoutStore } from "../../store/workoutStore";
import { libraryItemsFromNames } from "../../types/library";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { confirmDestructive } from "../../utils/alerts";

jest.mock("expo-router", () => {
  const React = require("react");
  return {
    router: {
      navigate: jest.fn(),
    },
    useLocalSearchParams: jest.fn(),
    useFocusEffect: (callback: () => void) => {
      React.useEffect(() => callback(), [callback]);
    },
  };
});

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: ({ name }: { name: string }) =>
      React.createElement(Text, null, `icon:${name}`),
  };
});

jest.mock("../../utils/alerts", () => ({
  confirmDestructive: jest.fn(),
  confirmDeleteCustomExercise: jest.fn(),
  promptSignIn: jest.fn(() => true),
}));

jest.mock("../../components/ExerciseInfoButton", () => {
  const React = require("react");
  const { Pressable, Text } = require("react-native");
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
  const { Pressable, Text } = require("react-native");
  return function MockRemoveButton({ onPress }: { onPress: () => void }) {
    return React.createElement(
      Pressable,
      { onPress, accessibilityLabel: "remove-exercise" },
      React.createElement(Text, null, "Remove"),
    );
  };
});

jest.mock("../../components/ExerciseInfoSheet", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return function MockExerciseInfoSheet() {
    return React.createElement(Text, null, "ExerciseInfoSheet");
  };
});

jest.mock("../../hooks/useExerciseInfoSheet", () => ({
  useExerciseInfoSheet: () => ({
    exerciseName: null,
    openInfo: jest.fn(),
    closeInfo: jest.fn(),
  }),
}));

jest.mock("../../components/TemplateExercisePicker", () => {
  const React = require("react");
  const { Pressable, Text } = require("react-native");
  return function MockTemplateExercisePicker({
    visible,
    onClose,
    onAddSelected,
    exercisePool,
  }: {
    visible: boolean;
    onClose: () => void;
    onAddSelected: (names: string[]) => void;
    exercisePool?: string[];
  }) {
    if (!visible) return null;
    return React.createElement(
      Pressable,
      {
        testID: "mock-exercise-picker",
        onPress: () => {
          onAddSelected(["Push-Up"]);
          onClose();
        },
      },
      React.createElement(
        Text,
        null,
        exercisePool == null
          ? "Using full catalogue"
          : `Using library pool (${exercisePool.length})`,
      ),
    );
  };
});

const mockUseLocalSearchParams = useLocalSearchParams as jest.MockedFunction<
  typeof useLocalSearchParams
>;

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderDaySetup() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <DaySetupScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

function resetStore() {
  useWorkoutStore.setState({
    sessions: [],
    activeSession: null,
    scheduleLoaded: true,
    libraryExercises: libraryItemsFromNames(["Push-Up", "Hip Thrust (Barbell)"]),
    weeklySchedule: {},
  });
}

function enterSetup() {
  fireEvent.press(screen.getByTestId("day-setup-setup"));
  fireEvent.press(screen.getByTestId("day-setup-intro-continue"));
}

async function selectFocus(label: string) {
  fireEvent.press(screen.getByTestId("day-setup-focus-trigger"));
  await act(async () => {
    await Promise.resolve();
  });
  fireEvent.press(screen.getByText(label));
  fireEvent.press(screen.getByTestId("day-setup-focus-done"));
}

describe("DaySetupScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
    mockUseLocalSearchParams.mockReturnValue({ day: "Wed" });
    resetStore();
  });

  it("shows loading until the schedule has hydrated", () => {
    useWorkoutStore.setState({ scheduleLoaded: false });

    renderDaySetup();

    expect(screen.getByText("LOADING…")).toBeTruthy();
    expect(screen.queryByText("WED")).toBeNull();
  });

  it("renders an empty day with setup CTA and no edit", () => {
    renderDaySetup();

    expect(screen.getByTestId("day-setup-empty")).toBeTruthy();
    expect(screen.getByText("No plan set for this day")).toBeTruthy();
    expect(screen.getByTestId("day-setup-setup")).toBeTruthy();
    expect(screen.queryByTestId("day-setup-edit")).toBeNull();
    expect(screen.queryByTestId("day-setup-save")).toBeNull();
    expect(screen.queryByTestId("day-setup-add-exercise")).toBeNull();
    expect(screen.queryByTestId("day-setup-from-template")).toBeNull();
  });

  it("renders an existing day in view mode with edit", () => {
    useWorkoutStore.setState({
      weeklySchedule: {
        Wed: {
          type: "gym",
          focuses: ["Upper Body"],
          exercises: [{ name: "Push-Up" }],
        },
      },
    });

    renderDaySetup();

    expect(screen.getByText("WED")).toBeTruthy();
    expect(screen.getByTestId("day-setup-edit")).toBeTruthy();
    expect(screen.queryByTestId("day-setup-save")).toBeNull();
    expect(screen.queryByTestId("day-setup-setup")).toBeNull();
    expect(screen.getByText("Push-Up")).toBeTruthy();
    expect(screen.getByText("💪 Upper Body")).toBeTruthy();
  });

  it("shows an intro modal before entering setup", () => {
    renderDaySetup();

    fireEvent.press(screen.getByTestId("day-setup-setup"));

    expect(screen.getByTestId("day-setup-intro-modal")).toBeTruthy();
    expect(screen.getByText("Set up this day")).toBeTruthy();
    expect(screen.queryByTestId("day-setup-save")).toBeNull();

    fireEvent.press(screen.getByTestId("day-setup-intro-continue"));

    expect(screen.getByTestId("day-setup-save")).toBeTruthy();
    expect(screen.getByTestId("day-setup-add-exercise")).toBeDisabled();
    expect(screen.getByTestId("day-setup-from-template")).toBeDisabled();
  });

  it("enters edit mode from set up this day with save disabled until changes", () => {
    renderDaySetup();
    enterSetup();

    expect(screen.getByTestId("day-setup-save")).toBeTruthy();
    expect(screen.getByTestId("day-setup-save")).toBeDisabled();
    expect(screen.queryByTestId("day-setup-empty")).toBeNull();
    expect(screen.queryByTestId("day-setup-edit")).toBeNull();
    expect(screen.getByText("Select focus areas...")).toBeTruthy();
  });

  it("enters edit mode from an existing day", () => {
    useWorkoutStore.setState({
      weeklySchedule: {
        Wed: {
          type: "gym",
          focuses: ["Upper Body"],
          exercises: [{ name: "Push-Up" }],
        },
      },
    });

    renderDaySetup();
    fireEvent.press(screen.getByTestId("day-setup-edit"));

    expect(screen.getByTestId("day-setup-save")).toBeTruthy();
    expect(screen.getByTestId("day-setup-save")).toBeDisabled();
    expect(screen.getByTestId("day-setup-add-exercise")).toBeTruthy();
  });

  it("hydrates the form when schedule data arrives", () => {
    useWorkoutStore.setState({ scheduleLoaded: false });
    const view = renderDaySetup();
    expect(screen.getByText("LOADING…")).toBeTruthy();

    act(() => {
      useWorkoutStore.setState({
        scheduleLoaded: true,
        weeklySchedule: {
          Wed: {
            type: "gym",
            focuses: ["Upper Body"],
            exercises: [{ name: "Push-Up" }],
          },
        },
      });
    });

    act(() => {
      view.rerender(
        <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
          <ThemeProvider>
            <DaySetupScreen />
          </ThemeProvider>
        </SafeAreaProvider>,
      );
    });

    expect(screen.getByText("Push-Up")).toBeTruthy();
    expect(screen.queryByText("LOADING…")).toBeNull();
  });

  it("clears the day when all focuses are removed and saved", async () => {
    useWorkoutStore.setState({
      weeklySchedule: {
        Wed: {
          type: "gym",
          focuses: ["Upper Body"],
          exercises: [{ name: "Push-Up" }],
        },
      },
    });

    renderDaySetup();
    fireEvent.press(screen.getByTestId("day-setup-edit"));
    fireEvent.press(screen.getByText("✕"));

    await act(async () => {
      fireEvent.press(screen.getByTestId("day-setup-save"));
    });

    expect(useWorkoutStore.getState().weeklySchedule.Wed).toBeUndefined();
    expect(router.navigate).toHaveBeenCalledWith("/plan");
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it("saves a configured gym day and returns to plan", async () => {
    renderDaySetup();
    enterSetup();

    await selectFocus("💪 Upper Body");
    await act(async () => {
      fireEvent.press(screen.getByTestId("day-setup-save"));
    });

    expect(useWorkoutStore.getState().weeklySchedule.Wed).toEqual({
      type: "gym",
      focuses: ["Upper Body"],
      exercises: [],
    });
    expect(router.navigate).toHaveBeenCalledWith("/plan");
  });

  it("shows rest day content when rest is selected in edit mode", () => {
    renderDaySetup();
    enterSetup();

    fireEvent.press(screen.getByText("Rest"));

    expect(screen.getByText("REST DAY")).toBeTruthy();
    expect(screen.queryByText("FOCUS · SELECT ONE OR MORE")).toBeNull();
    expect(screen.queryByTestId("day-setup-add-exercise")).toBeNull();
    expect(screen.queryByTestId("day-setup-from-template")).toBeNull();
  });

  it("navigates back to plan when there are no unsaved changes", () => {
    useWorkoutStore.setState({
      weeklySchedule: {
        Wed: {
          type: "gym",
          focuses: ["Upper Body"],
          exercises: [{ name: "Push-Up" }],
        },
      },
    });

    renderDaySetup();
    fireEvent.press(screen.getByText("← BACK"));

    expect(router.navigate).toHaveBeenCalledWith("/plan");
    expect(confirmDestructive).not.toHaveBeenCalled();
  });

  it("prompts before leaving with unsaved changes", async () => {
    renderDaySetup();
    enterSetup();

    await selectFocus("💪 Upper Body");
    fireEvent.press(screen.getByText("← BACK"));

    expect(confirmDestructive).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Unsaved Changes",
        confirmLabel: "Discard",
      }),
    );
  });

  it("shows add exercise disabled until a focus is selected", async () => {
    renderDaySetup();
    enterSetup();

    expect(screen.getByText("Select a focus to add exercises")).toBeTruthy();
    expect(screen.getByTestId("day-setup-add-exercise")).toBeDisabled();
    expect(screen.getByTestId("day-setup-from-template")).toBeDisabled();

    await selectFocus("💪 Upper Body");

    expect(screen.getByText("No exercises added yet")).toBeTruthy();
    expect(screen.getByTestId("day-setup-add-exercise")).not.toBeDisabled();
    expect(screen.getByTestId("day-setup-from-template")).not.toBeDisabled();
  });

  it("keeps focus options scrollable inside the dropdown", async () => {
    renderDaySetup();
    enterSetup();

    fireEvent.press(screen.getByTestId("day-setup-focus-trigger"));
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByTestId("day-setup-focus-dropdown")).toBeTruthy();
    expect(screen.getByTestId("day-setup-focus-list")).toBeTruthy();
    expect(screen.getByTestId("day-setup-focus-done")).toBeTruthy();
  });

  it("clears discarded edits when leaving day setup", async () => {
    const confirm = confirmDestructive as jest.MockedFunction<
      typeof confirmDestructive
    >;
    confirm.mockImplementation(({ onConfirm }) => {
      onConfirm();
    });

    renderDaySetup();
    enterSetup();
    await selectFocus("💪 Upper Body");

    expect(screen.getByText("EXERCISES")).toBeTruthy();
    expect(screen.queryByTestId("day-setup-empty")).toBeNull();

    fireEvent.press(screen.getByText("← BACK"));

    expect(router.navigate).toHaveBeenCalledWith("/plan");
    expect(screen.getByTestId("day-setup-empty")).toBeTruthy();
    expect(screen.queryByText("EXERCISES")).toBeNull();
    expect(screen.queryByTestId("day-setup-save")).toBeNull();
  });

  it("opens the template exercise picker and adds selected exercises", async () => {
    useWorkoutStore.setState({
      libraryExercises: libraryItemsFromNames(["Push-Up", "Bench Press (Barbell)"]),
    });

    renderDaySetup();
    enterSetup();

    await selectFocus("💪 Upper Body");
    fireEvent.press(screen.getByTestId("day-setup-add-exercise"));
    fireEvent.press(screen.getByTestId("mock-exercise-picker"));

    expect(screen.getByText("Push-Up")).toBeTruthy();
    expect(screen.queryByTestId("mock-exercise-picker")).toBeNull();
  });

  it("falls back to the full catalogue when the library is empty", async () => {
    useWorkoutStore.setState({
      libraryExercises: [],
    });

    renderDaySetup();
    enterSetup();

    await selectFocus("💪 Upper Body");
    fireEvent.press(screen.getByTestId("day-setup-add-exercise"));

    expect(screen.getByText("Using full catalogue")).toBeTruthy();
  });

  it("uses the saved library pool when exercises exist", async () => {
    useWorkoutStore.setState({
      libraryExercises: libraryItemsFromNames(["Push-Up", "Bench Press (Barbell)"]),
    });

    renderDaySetup();
    enterSetup();

    await selectFocus("💪 Upper Body");
    fireEvent.press(screen.getByTestId("day-setup-add-exercise"));

    expect(screen.getByText(/Using library pool/)).toBeTruthy();
  });

  it("copies template exercise names onto the day and skips duplicates", async () => {
    useWorkoutStore.setState({
      weeklySchedule: {
        Wed: {
          type: "gym",
          focuses: ["Upper Body"],
          exercises: [{ name: "Arm Circles" }],
        },
      },
    });

    renderDaySetup();
    fireEvent.press(screen.getByTestId("day-setup-edit"));
    fireEvent.press(screen.getByTestId("day-setup-from-template"));

    expect(screen.getByTestId("day-setup-template-sheet")).toBeTruthy();
    expect(screen.getByText("MATCHES YOUR FOCUS")).toBeTruthy();
    expect(screen.getByText("OTHER TEMPLATES")).toBeTruthy();
    expect(
      screen.getByTestId("day-setup-template-upper-body-mobility"),
    ).toBeTruthy();

    fireEvent.press(screen.getByTestId("day-setup-template-upper-body-mobility"));

    expect(screen.queryByTestId("day-setup-template-sheet")).toBeNull();
    expect(screen.getAllByText("Arm Circles")).toHaveLength(1);
    expect(screen.getByText("Cat-Cow")).toBeTruthy();
    expect(screen.getByText("Thread the Needle")).toBeTruthy();
    expect(screen.getByText("Shoulder Opener")).toBeTruthy();
  });
});
