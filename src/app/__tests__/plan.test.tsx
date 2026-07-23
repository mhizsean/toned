import {
  describe,
  it,
  expect,
  beforeEach,
  jest,
} from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import PlanScreen from "../plan";
import { useWorkoutStore } from "../../store/workoutStore";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: ({ name }: { name: string }) =>
      React.createElement(Text, null, name),
  };
});

jest.mock("expo-router", () => {
  const React = require("react");
  return {
    router: {
      push: jest.fn(),
    },
    useLocalSearchParams: jest.fn(() => ({})),
    useFocusEffect: (callback: () => void) => {
      React.useEffect(() => callback(), [callback]);
    },
  };
});

jest.mock("../../constants/planning", () => {
  const actual = jest.requireActual("../../constants/planning") as {
    getToday: () => string;
    DAYS: readonly string[];
    getTypeBadge: (colors: import("../../constants/theme").ColorScheme) => Record<
      string,
      { label: string; color: string }
    >;
  };

  return {
    getToday: () => "Wed",
    DAYS: actual.DAYS,
    getTypeBadge: actual.getTypeBadge,
  };
});

jest.mock("../../components/AddExerciseSheet", () => {
  const React = require("react");
  const { View, Text, Pressable } = require("react-native");
  return function MockAddExerciseSheet({
    visible,
    onClose,
  }: {
    visible: boolean;
    onClose: () => void;
  }) {
    if (!visible) return null;
    return React.createElement(
      View,
      null,
      React.createElement(Text, null, "AddExerciseSheet"),
      React.createElement(
        Pressable,
        { onPress: onClose },
        React.createElement(Text, null, "Close sheet"),
      ),
    );
  };
});

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderPlan() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <PlanScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

function resetStore() {
  useWorkoutStore.setState({
    sessions: [],
    activeSession: null,
    finishedForTodayDate: null,
    scheduleLoaded: false,
    libraryExercises: [],
    weeklySchedule: {},
  });
}

describe("PlanScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetStore();
  });

  it("renders the schedule tab with all weekdays", () => {
    renderPlan();

    expect(screen.getByText("YOUR PLAN")).toBeTruthy();
    expect(screen.getByText("SCHEDULE")).toBeTruthy();
    expect(screen.getByTestId("schedule-week-navigator")).toBeTruthy();
    expect(screen.getByTestId("schedule-week-label")).toBeTruthy();
    expect(screen.getByTestId("schedule-day-card-Mon")).toBeTruthy();
    expect(screen.getByTestId("schedule-day-card-Sun")).toBeTruthy();
  });

  it("navigates weeks from the week navigator", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 12, 0, 0));

    try {
      renderPlan();
      expect(screen.getByText("WEEK 29 · JUL 2026")).toBeTruthy();

      fireEvent.press(screen.getByTestId("schedule-week-prev"));
      expect(screen.getByText("WEEK 28 · JUL 2026")).toBeTruthy();

      fireEvent.press(screen.getByTestId("schedule-week-next"));
      fireEvent.press(screen.getByTestId("schedule-week-next"));
      expect(screen.getByText("WEEK 30 · JUL 2026")).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it("scrolls within schedule when a week navigator day is pressed", () => {
    renderPlan();

    fireEvent.press(screen.getByTestId("schedule-week-day-Fri"));
    expect(router.push).not.toHaveBeenCalled();
  });

  it("resets to the current week when returning to schedule", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 12, 0, 0));

    try {
      renderPlan();
      expect(screen.getByText("WEEK 29 · JUL 2026")).toBeTruthy();

      fireEvent.press(screen.getByTestId("schedule-week-prev"));
      expect(screen.getByText("WEEK 28 · JUL 2026")).toBeTruthy();

      fireEvent.press(screen.getByText("LIBRARY"));
      fireEvent.press(screen.getByText("SCHEDULE"));
      expect(screen.getByText("WEEK 29 · JUL 2026")).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it("highlights today and shows configured schedule details", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 12, 0, 0)); // Wed

    try {
      useWorkoutStore.setState({
        weeklySchedule: {
          Wed: {
            type: "gym",
            focuses: ["Upper Body"],
            exercises: [{ name: "Push-Up" }, { name: "Hip Thrust (Barbell)" }],
          },
        },
      });

      renderPlan();

      expect(screen.getByText("TODAY")).toBeTruthy();
      expect(screen.getByText("UPPER BODY")).toBeTruthy();
      expect(screen.getByText("Push-Up")).toBeTruthy();
      expect(screen.getByText("Hip Thrust (Barbell)")).toBeTruthy();
      expect(screen.getByText("WED 15 Jul")).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it("shows setup prompt for days without a schedule", () => {
    renderPlan();

    expect(screen.getAllByText("Tap to plan this day")).toHaveLength(7);
  });

  it("shows setup prompt when a gym day has no focuses", () => {
    useWorkoutStore.setState({
      weeklySchedule: {
        Wed: {
          type: "gym",
          focuses: [],
          exercises: [],
        },
      },
    });

    renderPlan();

    expect(screen.getAllByText("Tap to plan this day")).toHaveLength(7);
    expect(screen.queryByText("No focus set")).toBeNull();
  });

  it("navigates to day setup when a day card is pressed", () => {
    renderPlan();

    fireEvent.press(screen.getByTestId("schedule-day-card-Wed"));

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/day-setup",
      params: { day: "Wed" },
    });
  });

  it("shows done summary when a day has logged sessions", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 12, 0, 0));

    try {
      useWorkoutStore.setState({
        weeklySchedule: {
          Mon: {
            type: "gym",
            focuses: ["Glutes & Legs"],
            exercises: [{ name: "Hip Thrust (Barbell)" }],
          },
        },
        sessions: [
          {
            id: "1",
            date: "2026-07-13T10:00:00",
            elapsedMs: 38 * 60 * 1000,
            exercises: [
              {
                name: "Hip Thrust (Barbell)",
                sets: [{ weight: 60, reps: 8 }],
              },
            ],
          },
        ],
      });

      renderPlan();

      expect(screen.getByText("✓ Done")).toBeTruthy();
      expect(screen.getByText("GLUTES & LEGS")).toBeTruthy();
      expect(screen.getByText("38 min · 1 set · 60kg top")).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it("marks today done using finishedForTodayDate", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 12, 0, 0));

    try {
      useWorkoutStore.setState({
        weeklySchedule: {
          Wed: {
            type: "gym",
            focuses: ["Upper Body"],
            exercises: [{ name: "Push-Up" }],
          },
        },
        finishedForTodayDate: "2026-07-15T18:00:00",
        sessions: [
          {
            id: "1",
            date: "2026-07-15T10:00:00",
            elapsedMs: 20 * 60 * 1000,
            exercises: [
              { name: "Push-Up", sets: [{ weight: 0, reps: 12 }] },
            ],
          },
        ],
      });

      renderPlan();

      expect(screen.getByText("✓ Done")).toBeTruthy();
      expect(screen.getByText("UPPER BODY")).toBeTruthy();
      expect(screen.queryByText("TODAY")).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it("does not mark a day done from an empty session", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 12, 0, 0));

    try {
      useWorkoutStore.setState({
        weeklySchedule: {
          Mon: {
            type: "gym",
            focuses: ["Glutes & Legs"],
            exercises: [{ name: "Hip Thrust (Barbell)" }],
          },
        },
        sessions: [
          {
            id: "1",
            date: "2026-07-13T10:00:00",
            exercises: [{ name: "Hip Thrust (Barbell)", sets: [] }],
          },
        ],
      });

      renderPlan();

      expect(screen.queryByText("✓ Done")).toBeNull();
      expect(screen.getByText("Planned")).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it("shows rest day card copy", () => {
    useWorkoutStore.setState({
      weeklySchedule: {
        Thu: { type: "rest", focuses: [], exercises: [] },
      },
    });

    renderPlan();

    expect(screen.getByText("😴  REST")).toBeTruthy();
    expect(screen.getByText("Recovery · Walk · Stretch")).toBeTruthy();
  });

  it("shows empty library state on the library tab", () => {
    renderPlan();

    fireEvent.press(screen.getByText("LIBRARY"));

    expect(screen.getByText("NO EXERCISES YET")).toBeTruthy();
    expect(screen.getByText("+ ADD EXERCISES")).toBeTruthy();
  });

  it("lists library exercises grouped by category", () => {
    useWorkoutStore.setState({
      libraryExercises: ["Push-Up", "Jump Rope"],
    });

    renderPlan();
    fireEvent.press(screen.getByText("LIBRARY"));

    expect(screen.getByText("FILTER BY TAG")).toBeTruthy();
    expect(screen.getByText("Upper Body")).toBeTruthy();
    expect(screen.getByText("Full Body")).toBeTruthy();
  });

  it("filters library exercises by tag", () => {
    useWorkoutStore.setState({
      libraryExercises: ["Push-Up", "Jump Rope"],
    });

    renderPlan();
    fireEvent.press(screen.getByText("LIBRARY"));
    fireEvent.press(screen.getByText("Cardio"));

    expect(screen.queryByText("Upper Body")).toBeNull();
    expect(screen.getByText("Full Body")).toBeTruthy();
  });

  it("expands a library category to show exercises", () => {
    useWorkoutStore.setState({
      libraryExercises: ["Push-Up"],
    });

    renderPlan();
    fireEvent.press(screen.getByText("LIBRARY"));
    fireEvent.press(screen.getByText(/1 exercise/));

    expect(screen.getByText("Push-Up")).toBeTruthy();
    expect(screen.getByText("▲")).toBeTruthy();
    expect(screen.getAllByText("Home").length).toBeGreaterThanOrEqual(1);
  });

  it("opens the add exercise sheet", () => {
    renderPlan();

    fireEvent.press(screen.getByText("LIBRARY"));
    fireEvent.press(screen.getByText("+ ADD EXERCISES"));

    expect(screen.getByText("AddExerciseSheet")).toBeTruthy();
  });

  it("removes an exercise from the library via the remove button", () => {
    useWorkoutStore.setState({
      libraryExercises: ["Push-Up"],
    });

    renderPlan();
    fireEvent.press(screen.getByText("LIBRARY"));
    fireEvent.press(screen.getByText(/1 exercise/));
    fireEvent.press(screen.getByText("✕"));

    expect(useWorkoutStore.getState().libraryExercises).toEqual([]);
  });
});
