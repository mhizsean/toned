import {
  describe,
  it,
  expect,
  beforeEach,
  jest,
} from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";
import SessionsScreen from "../sessions";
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
  useLocalSearchParams: jest.fn(),
  router: {
    push: jest.fn(),
  },
}));

const mockUseLocalSearchParams = useLocalSearchParams as jest.MockedFunction<
  typeof useLocalSearchParams
>;
const { router } = jest.requireMock("expo-router") as {
  router: { push: jest.Mock };
};

function renderSessions() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <SessionsScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("SessionsScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseLocalSearchParams.mockReturnValue({});
  });

  it("lists all templates by default", () => {
    renderSessions();

    expect(screen.getByText("SESSIONS")).toBeTruthy();
    expect(screen.getByText("Full Body Activation")).toBeTruthy();
    expect(screen.getByText("20-min Steady State Treadmill")).toBeTruthy();
    expect(screen.getByText("Lower Body Cooldown")).toBeTruthy();
    expect(screen.getAllByText("SYSTEM").length).toBeGreaterThan(0);
    expect(screen.getAllByText("YOUR SAVED").length).toBe(2);
  });

  it("lands on the pre-workout filter from quick start params", () => {
    mockUseLocalSearchParams.mockReturnValue({ tab: "pre-workout" });
    renderSessions();

    expect(screen.getByText("Full Body Activation")).toBeTruthy();
    expect(screen.getByText("Leg Day Prep")).toBeTruthy();
    expect(screen.queryByText("20-min Steady State Treadmill")).toBeNull();
    expect(screen.queryByText("Lower Body Cooldown")).toBeNull();
  });

  it("filters to saved templates", () => {
    renderSessions();
    fireEvent.press(screen.getByTestId("sessions-filter-saved"));

    expect(screen.getByText("Leg Day Prep")).toBeTruthy();
    expect(screen.getByText("10-min HIIT Bike")).toBeTruthy();
    expect(screen.queryByText("Full Body Activation")).toBeNull();
  });

  it("opens a template detail from the list", () => {
    renderSessions();
    fireEvent.press(
      screen.getByTestId("session-template-glutes-legs-full-warmup"),
    );

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/session-template",
      params: { id: "glutes-legs-full-warmup" },
    });
  });

  it("cycles sort modes from the sort button", () => {
    renderSessions();

    fireEvent.press(screen.getByTestId("sessions-sort"));
    expect(
      screen.getAllByTestId(/session-template-/)[0],
    ).toHaveProp("testID", "session-template-upper-body-mobility");

    fireEvent.press(screen.getByTestId("sessions-sort"));
    expect(
      screen.getAllByTestId(/session-template-/)[0],
    ).toHaveProp("testID", "session-template-steady-state-treadmill");

    fireEvent.press(screen.getByTestId("sessions-sort"));
    expect(
      screen.getAllByTestId(/session-template-/)[0],
    ).toHaveProp("testID", "session-template-hiit-bike");

    fireEvent.press(screen.getByTestId("sessions-sort"));
    expect(
      screen.getAllByTestId(/session-template-/)[0],
    ).toHaveProp("testID", "session-template-upper-body-mobility");

    fireEvent.press(screen.getByTestId("sessions-sort"));
    expect(
      screen.getAllByTestId(/session-template-/)[0],
    ).toHaveProp("testID", "session-template-glutes-legs-full-warmup");
  });
});
