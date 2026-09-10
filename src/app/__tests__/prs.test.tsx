import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  jest,
} from "@jest/globals";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import PRsScreen from "../prs";
import { useWorkoutStore } from "../../store/workoutStore";
import { useProfileStore } from "../../store/profileStore";
import { useWeightLogStore } from "../../store/weightLogStore";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { EMPTY_PROFILE } from "../../types/profile";
import { Session } from "../../types";

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const SAMPLE_DAY = new Date(2026, 5, 17, 12, 0, 0);

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: ({ name }: { name: string }) =>
      React.createElement(Text, null, name),
  };
});

jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
}));

function renderPRs() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <PRsScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

function resetStore() {
  useWorkoutStore.setState({
    sessions: [],
    activeSession: null,
    scheduleLoaded: false,
    libraryExercises: [],
    weeklySchedule: {},
  });
  useProfileStore.setState({
    profile: null,
    loaded: true,
    isSignedIn: false,
  });
  useWeightLogStore.setState({
    entries: [],
    loaded: true,
  });
}

describe("PRsScreen", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(SAMPLE_DAY);
    jest.clearAllMocks();
    resetStore();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows volume, body weight, and an empty lifts state when there are no sessions", () => {
    renderPRs();

    expect(screen.getByText("RECORDS")).toBeTruthy();
    expect(screen.getByText("0 LIFTS TRACKED")).toBeTruthy();
    expect(screen.getByTestId("records-volume-card")).toBeTruthy();
    expect(screen.getByText("Log loaded sets to see week-by-week volume")).toBeTruthy();
    expect(screen.getByText("Log a weigh-in to start a trend")).toBeTruthy();
    expect(screen.getByText("NO PRs YET")).toBeTruthy();
    expect(screen.getByText("Log sessions to see your records here")).toBeTruthy();
  });

  it("renders weighted lift PRs with primary and secondary values", () => {
    useWorkoutStore.setState({
      sessions: [
        {
          id: "1",
          date: "2026-06-17T10:00:00.000Z",
          exercises: [
            {
              name: "Hip Thrust (Barbell)",
              sets: [{ weight: 100, reps: 5 }],
            },
          ],
        },
      ],
    });

    renderPRs();

    expect(screen.getByText("RECORDS")).toBeTruthy();
    expect(screen.getByText("1 LIFT TRACKED")).toBeTruthy();
    expect(screen.getByText("Hip Thrust (Barbell)")).toBeTruthy();
    expect(screen.getByText("100kg")).toBeTruthy();
    expect(screen.getByText("5 reps")).toBeTruthy();
    expect(screen.getByText("WED, 17 JUN 2026")).toBeTruthy();
  });

  it("opens PR history when a lift is tapped", () => {
    useWorkoutStore.setState({
      sessions: [
        {
          id: "1",
          date: "2026-06-17T10:00:00.000Z",
          exercises: [
            {
              name: "Hip Thrust (Barbell)",
              sets: [{ weight: 100, reps: 5 }],
            },
          ],
        },
      ],
    });

    renderPRs();
    fireEvent.press(screen.getByTestId("pr-row-Hip Thrust (Barbell)"));

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/pr-history",
      params: { name: "Hip Thrust (Barbell)" },
    });
  });

  it("shows this week's loaded volume", () => {
    useWorkoutStore.setState({
      sessions: [
        {
          id: "1",
          date: "2026-06-17T10:00:00.000Z",
          exercises: [
            {
              name: "Hip Thrust (Barbell)",
              sets: [{ weight: 100, reps: 5 }],
            },
          ],
        },
      ],
    });

    renderPRs();

    expect(screen.getByText("500 kg this week")).toBeTruthy();
    expect(screen.getByTestId("records-volume-bars")).toBeTruthy();
  });

  it("shows a body-weight trend from logged weigh-ins", () => {
    useWeightLogStore.setState({
      loaded: true,
      entries: [
        { date: "2026-06-01", weightKg: 72 },
        { date: "2026-06-17", weightKg: 70 },
      ],
    });
    useProfileStore.setState({
      loaded: true,
      isSignedIn: false,
      profile: {
        ...EMPTY_PROFILE,
        weight: "70",
        weightUnit: "kg",
        bodyGoal: "Lose 2kg",
        bodyGoalDate: "August",
      },
    });

    renderPRs();

    expect(screen.getByText("70kg")).toBeTruthy();
    expect(screen.getByText("−2kg")).toBeTruthy();
    expect(screen.getByText("Lose 2kg · August")).toBeTruthy();
    expect(screen.getByTestId("records-weight-bars")).toBeTruthy();
  });

  it("renders bodyweight PRs without a kg value", () => {
    useWorkoutStore.setState({
      sessions: [
        {
          id: "1",
          date: "2026-06-17T10:00:00.000Z",
          exercises: [
            {
              name: "Push-Up",
              sets: [{ weight: 0, reps: 20 }],
            },
          ],
        },
      ],
    });

    renderPRs();

    expect(screen.getByText("20")).toBeTruthy();
    expect(screen.getByText("reps")).toBeTruthy();
    expect(screen.queryByText("0kg")).toBeNull();
  });

  it("renders timed PRs as clock-style durations without a secondary label", () => {
    useWorkoutStore.setState({
      sessions: [
        {
          id: "1",
          date: "2026-06-17T10:00:00.000Z",
          exercises: [
            {
              name: "Jump Rope",
              sets: [{ weight: 0, reps: 45 }],
            },
          ],
        },
      ],
    });

    renderPRs();

    expect(screen.getByText("45s")).toBeTruthy();
    expect(screen.queryByText("reps")).toBeNull();
  });

  it("uses plural lift count when multiple exercises have PRs", () => {
    const sessions: Session[] = [
      {
        id: "1",
        date: "2026-06-17T10:00:00.000Z",
        exercises: [
          { name: "Push-Up", sets: [{ weight: 0, reps: 15 }] },
          { name: "Hip Thrust (Barbell)", sets: [{ weight: 100, reps: 5 }] },
        ],
      },
    ];
    useWorkoutStore.setState({ sessions });

    renderPRs();

    expect(screen.getByText("2 LIFTS TRACKED")).toBeTruthy();
    expect(screen.getByText("Push-Up")).toBeTruthy();
    expect(screen.getByText("Hip Thrust (Barbell)")).toBeTruthy();
  });
});
