import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  jest,
} from "@jest/globals";
import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import SessionTemplateScreen from "../session-template";
import { useWorkoutStore } from "../../store/workoutStore";
import { useSessionTemplateStore } from "../../store/sessionTemplateStore";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { getSessionTemplateById } from "../../data/sessionTemplates";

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
    push: jest.fn(),
  },
  useLocalSearchParams: jest.fn(),
}));

const mockUseLocalSearchParams = useLocalSearchParams as jest.MockedFunction<
  typeof useLocalSearchParams
>;

async function flushPromises() {
  await act(async () => {
    await Promise.resolve();
  });
}

function renderDetail() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <SessionTemplateScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("SessionTemplateScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseLocalSearchParams.mockReturnValue({
      id: "glutes-legs-full-warmup",
    });
    useWorkoutStore.setState({
      sessions: [],
      activeSession: null,
      finishedForTodayDate: null,
      scheduleLoaded: false,
      libraryExercises: ["Push-Up"],
      weeklySchedule: {},
    });
    useSessionTemplateStore.setState({ overrides: {}, loaded: true });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("renders template details and exercises", () => {
    renderDetail();

    expect(
      screen.getByText("GLUTES & LEGS – FULL WARMUP"),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Wakes up the glutes and hamstrings before heavy compound lifts.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("10 min")).toBeTruthy();
    expect(screen.getByText("5 exercises")).toBeTruthy();
    expect(screen.getByText("Glutes & Legs")).toBeTruthy();
    expect(screen.getByText("SYSTEM TEMPLATE")).toBeTruthy();
    expect(screen.getByText("Hip Thrust (Smith Machine)")).toBeTruthy();
    expect(screen.getAllByText("3 × 10").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Romanian Deadlift")).toBeTruthy();
    expect(screen.getAllByText("3 × 12").length).toBeGreaterThanOrEqual(1);
  });

  it("starts a workout from the template", async () => {
    renderDetail();
    fireEvent.press(screen.getByTestId("session-template-start"));
    await flushPromises();

    expect(
      useWorkoutStore.getState().activeSession?.exercises.map((e) => e.name),
    ).toEqual([
      "Hip Thrust (Smith Machine)",
      "Romanian Deadlift",
      "Cable Kickback",
      "Bulgarian Split Squat",
      "Walking Lunge",
    ]);
    expect(router.replace).toHaveBeenCalledWith("/session");
  });

  it("opens the edit screen", () => {
    renderDetail();
    fireEvent.press(screen.getByTestId("session-template-edit"));

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/edit-session-template",
      params: { id: "glutes-legs-full-warmup" },
    });
  });

  it("shows saved template overrides on the detail screen", () => {
    const base = getSessionTemplateById("glutes-legs-full-warmup")!;
    useSessionTemplateStore.setState({
      overrides: {
        "glutes-legs-full-warmup": {
          ...base,
          title: "My Leg Day Warmup",
          exercises: [{ name: "Romanian Deadlift", sets: 3, reps: 12 }],
        },
      },
    });

    renderDetail();

    expect(screen.getByText("MY LEG DAY WARMUP")).toBeTruthy();
    expect(screen.getByText("Romanian Deadlift")).toBeTruthy();
    expect(screen.queryByText("Hip Thrust (Smith Machine)")).toBeNull();
  });

  it("shows missing state for unknown ids", () => {
    mockUseLocalSearchParams.mockReturnValue({ id: "missing" });
    renderDetail();

    expect(screen.getByText("SESSION NOT FOUND")).toBeTruthy();
  });
});
