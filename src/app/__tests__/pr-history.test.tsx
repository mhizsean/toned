import {
  describe,
  it,
  expect,
  beforeEach,
  jest,
} from "@jest/globals";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import PRHistoryScreen from "../pr-history";
import { useWorkoutStore } from "../../store/workoutStore";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";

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
  router: {
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
  useLocalSearchParams: jest.fn(),
}));

function renderHistory() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <PRHistoryScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("PRHistoryScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (
      useLocalSearchParams as jest.MockedFunction<typeof useLocalSearchParams>
    ).mockReturnValue({ name: "Hip Thrust (Barbell)" });
    useWorkoutStore.setState({
      sessions: [
        {
          id: "1",
          date: "2026-06-01T10:00:00.000Z",
          exercises: [
            {
              name: "Hip Thrust (Barbell)",
              sets: [{ weight: 80, reps: 8 }],
            },
          ],
        },
        {
          id: "2",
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
  });

  it("lists when the record moved, newest first", () => {
    renderHistory();

    expect(screen.getByText("PR HISTORY")).toBeTruthy();
    expect(screen.getByText("HIP THRUST (BARBELL)")).toBeTruthy();
    expect(screen.getByText("100kg × 5")).toBeTruthy();
    expect(screen.getByText("from 80kg × 8")).toBeTruthy();
    expect(screen.getByText("80kg × 8")).toBeTruthy();
    expect(screen.getByText("first record")).toBeTruthy();
  });

  it("goes back to Records", () => {
    renderHistory();
    fireEvent.press(screen.getByLabelText("Go back"));
    expect(router.back).toHaveBeenCalled();
  });
});
