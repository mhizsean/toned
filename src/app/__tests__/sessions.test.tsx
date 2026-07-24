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
import { useSessionTemplateStore } from "../../store/sessionTemplateStore";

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
    useSessionTemplateStore.setState({
      overrides: {},
      removedIds: [],
      loaded: true,
    });
  });

  it("lists all templates by default", () => {
    renderSessions();

    expect(screen.getByText("SESSIONS")).toBeTruthy();
    expect(screen.getByText("Full Body Activation")).toBeTruthy();
    expect(screen.getByText("20-min Steady State Treadmill")).toBeTruthy();
    expect(screen.getByText("Lower Body Cooldown")).toBeTruthy();
    expect(screen.getByTestId("session-saved-mark-leg-day-prep")).toBeTruthy();
    expect(screen.getByTestId("session-saved-mark-hiit-bike")).toBeTruthy();
    expect(
      screen.queryByTestId("session-saved-mark-full-body-activation"),
    ).toBeNull();
    expect(
      screen.getByTestId("session-icon-full-body-activation").props.style,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: expect.any(String) }),
      ]),
    );
  });

  it("lands on the pre-workout filter from quick start params", () => {
    mockUseLocalSearchParams.mockReturnValue({ tab: "pre-workout" });
    renderSessions();

    expect(screen.getByText("Full Body Activation")).toBeTruthy();
    expect(screen.getByText("Leg Day Prep")).toBeTruthy();
    expect(screen.queryByText("20-min Steady State Treadmill")).toBeNull();
    expect(screen.queryByText("Lower Body Cooldown")).toBeNull();
  });

  it("filters to saved templates and hides redundant saved marks", () => {
    renderSessions();
    fireEvent.press(screen.getByTestId("sessions-filter-saved"));

    expect(screen.getByText("Leg Day Prep")).toBeTruthy();
    expect(screen.getByText("10-min HIIT Bike")).toBeTruthy();
    expect(screen.queryByText("Full Body Activation")).toBeNull();
    expect(screen.queryByTestId("session-saved-mark-leg-day-prep")).toBeNull();
    expect(screen.queryByTestId("session-saved-mark-hiit-bike")).toBeNull();
  });

  it("shows the saved empty card and browses all templates", () => {
    useSessionTemplateStore.setState({
      overrides: {},
      removedIds: ["leg-day-prep", "hiit-bike"],
      loaded: true,
    });
    renderSessions();
    fireEvent.press(screen.getByTestId("sessions-filter-saved"));

    expect(screen.getByTestId("sessions-saved-empty")).toBeTruthy();
    expect(screen.getByText("NO TEMPLATES FOUND")).toBeTruthy();
    expect(
      screen.getByText(
        "You haven't saved any templates yet. Save one from a workout you like, or browse system templates to get started.",
      ),
    ).toBeTruthy();

    fireEvent.press(screen.getByTestId("sessions-browse-all"));

    expect(screen.getByText("Full Body Activation")).toBeTruthy();
    expect(screen.queryByTestId("sessions-saved-empty")).toBeNull();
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
