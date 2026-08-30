import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  jest,
} from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";
import HistoryScreen from "../history";
import { useWorkoutStore } from "../../store/workoutStore";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Session } from "../../types";
import { getCalendarDayKey } from "../../utils/sessionHistory";

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: ({ name }: { name: string }) =>
      React.createElement(Text, null, name),
  };
});

jest.mock("expo-router", () => ({
  useLocalSearchParams: jest.fn(),
  router: {
    back: jest.fn(),
    replace: jest.fn(),
    push: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
}));

const mockUseLocalSearchParams = useLocalSearchParams as jest.MockedFunction<
  typeof useLocalSearchParams
>;

const SAMPLE_DAY = new Date(2026, 5, 17, 12, 0, 0);
const SESSION: Session = {
  id: "session-1",
  date: "2026-06-17T10:00:00.000Z",
  exercises: [
    {
      name: "Push-Up",
      sets: [
        { weight: 0, reps: 12 },
        { weight: 0, reps: 15 },
      ],
    },
    {
      name: "Hip Thrust (Barbell)",
      sets: [{ weight: 100, reps: 8 }],
    },
  ],
  elapsedMs: 32 * 60 * 1000,
};

function renderHistory() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <HistoryScreen />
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

describe("HistoryScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(SAMPLE_DAY);
    mockUseLocalSearchParams.mockReturnValue({});
    resetStore();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows empty state when there are no sessions", () => {
    renderHistory();

    expect(screen.getByText("NO HISTORY")).toBeTruthy();
    expect(screen.getByText("Complete a session to see it here")).toBeTruthy();
  });

  it("renders redesigned cards with filters and no delete controls", () => {
    useWorkoutStore.setState({
      sessions: [
        {
          id: "session-weighted",
          date: "2026-06-17T10:00:00.000Z",
          exercises: [
            {
              name: "Hip Thrust (Barbell)",
              sets: [{ weight: 100, reps: 8 }],
            },
          ],
          elapsedMs: 32 * 60 * 1000,
        },
      ],
    });

    renderHistory();

    expect(screen.getByText("HISTORY")).toBeTruthy();
    expect(screen.getByTestId("history-filter-all")).toBeTruthy();
    expect(screen.getByText("All Time")).toBeTruthy();
    expect(screen.getByText("THIS WEEK")).toBeTruthy();
    expect(screen.getByText("GLUTES & LEGS")).toBeTruthy();
    expect(screen.getByText("32 min")).toBeTruthy();
    expect(screen.getByText("1 exercise · 1 set")).toBeTruthy();
    expect(screen.queryByLabelText("delete-day")).toBeNull();
  });

  it("groups multiple sessions from the same day", () => {
    useWorkoutStore.setState({
      sessions: [
        SESSION,
        {
          id: "session-2",
          date: "2026-06-17T18:00:00.000Z",
          exercises: [{ name: "Plank", sets: [{ weight: 0, reps: 60 }] }],
        },
      ],
    });

    renderHistory();

    expect(screen.getByText("3 exercises · 4 sets")).toBeTruthy();
    fireEvent.press(screen.getByTestId("history-day-2026-06-17"));
    expect(screen.getByText("Plank")).toBeTruthy();
  });

  it("shows set details when expanded", () => {
    useWorkoutStore.setState({ sessions: [SESSION] });

    renderHistory();

    expect(screen.queryByText(/100kg × 8/)).toBeNull();

    fireEvent.press(screen.getByTestId("history-day-2026-06-17"));
    expect(screen.getByText(/100kg × 8/)).toBeTruthy();
  });

  it("auto-expands a day from the expand route param", () => {
    mockUseLocalSearchParams.mockReturnValue({
      expand: getCalendarDayKey(SESSION.date),
    });
    useWorkoutStore.setState({ sessions: [SESSION] });

    renderHistory();

    expect(screen.getByText(/0kg × 12/)).toBeTruthy();
    expect(screen.getByText(/100kg × 8/)).toBeTruthy();
  });

  it("expands and collapses a day when the card is pressed", () => {
    useWorkoutStore.setState({ sessions: [SESSION] });

    renderHistory();

    expect(screen.queryByText(/0kg × 12/)).toBeNull();

    fireEvent.press(screen.getByTestId("history-day-2026-06-17"));
    expect(screen.getByText(/0kg × 12/)).toBeTruthy();

    fireEvent.press(screen.getByTestId("history-day-2026-06-17"));
    expect(screen.queryByText(/0kg × 12/)).toBeNull();
  });

  it("formats sets without an extra reps suffix", () => {
    useWorkoutStore.setState({
      sessions: [
        {
          id: "session-2",
          date: "2026-06-17T10:00:00.000Z",
          exercises: [
            {
              name: "Bulgarian Split Squat",
              sets: [{ weight: 20, reps: 10 }],
            },
          ],
        },
      ],
    });

    mockUseLocalSearchParams.mockReturnValue({
      expand: getCalendarDayKey("2026-06-17T10:00:00.000Z"),
    });
    renderHistory();

    expect(screen.getByText(/20kg × 10 per leg/)).toBeTruthy();
    expect(screen.queryByText(/per leg reps/)).toBeNull();
  });

  it("filters to this week", () => {
    useWorkoutStore.setState({
      sessions: [
        SESSION,
        {
          id: "old",
          date: "2026-05-01T10:00:00.000Z",
          exercises: [
            {
              name: "Hip Thrust (Barbell)",
              sets: [{ weight: 90, reps: 8 }],
            },
          ],
        },
      ],
    });

    renderHistory();
    fireEvent.press(screen.getByTestId("history-filter-week"));

    expect(screen.getByTestId("history-day-2026-06-17")).toBeTruthy();
    expect(screen.queryByTestId("history-day-2026-05-01")).toBeNull();
  });
});
