import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import GetToKnowYouScreen from "../auth/get-to-know-you";
import { AUTH_ROUTES } from "../../constants/auth";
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

jest.mock("expo-router", () => ({
  router: {
    back: jest.fn(),
    replace: jest.fn(),
    push: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
  useLocalSearchParams: jest.fn(),
}));

const mockUseLocalSearchParams = useLocalSearchParams as jest.MockedFunction<
  typeof useLocalSearchParams
>;

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderScreen() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <GetToKnowYouScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("GetToKnowYouScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseLocalSearchParams.mockReturnValue({ email: "you@example.com" });
  });

  it("renders name, optional age, and training goals", () => {
    renderScreen();

    expect(screen.getByPlaceholderText("Nickname or first name")).toBeTruthy();
    expect(screen.getByPlaceholderText("Your age")).toBeTruthy();
    expect(screen.getByText("Optional")).toBeTruthy();
    expect(screen.getByText("Build Muscle")).toBeTruthy();
    expect(screen.getByText("Lose Weight")).toBeTruthy();
    expect(screen.getByText("Tone Up")).toBeTruthy();
    expect(screen.getByText("General Fitness")).toBeTruthy();
    expect(
      screen.getByTestId("auth-get-to-know-you-submit").props.accessibilityState,
    ).toEqual(expect.objectContaining({ disabled: true }));
  });

  it("lets the user select multiple training goals", () => {
    renderScreen();

    fireEvent.press(screen.getByTestId("auth-goal-tone-up"));
    fireEvent.press(screen.getByTestId("auth-goal-build-muscle"));

    expect(screen.getByTestId("auth-goal-tone-up").props.accessibilityState).toEqual(
      expect.objectContaining({ selected: true }),
    );
    expect(
      screen.getByTestId("auth-goal-build-muscle").props.accessibilityState,
    ).toEqual(expect.objectContaining({ selected: true }));
    expect(
      screen.getByTestId("auth-goal-lose-weight").props.accessibilityState,
    ).toEqual(expect.objectContaining({ selected: false }));
  });

  it("does not require age to continue", () => {
    renderScreen();

    fireEvent.changeText(screen.getByTestId("auth-onboarding-name-input"), "Sam");
    fireEvent.press(screen.getByTestId("auth-goal-tone-up"));
    fireEvent.press(screen.getByTestId("auth-get-to-know-you-submit"));

    expect(router.push).toHaveBeenCalledWith({
      pathname: AUTH_ROUTES.moreAboutYou,
      params: {
        email: "you@example.com",
        name: "Sam",
        age: "",
        goals: "tone-up",
      },
    });
  });

  it("passes name, age, and selected goals to the next step", () => {
    renderScreen();

    fireEvent.changeText(screen.getByTestId("auth-onboarding-name-input"), "Sam");
    fireEvent.changeText(screen.getByTestId("auth-onboarding-age-input"), "28");
    fireEvent.press(screen.getByTestId("auth-goal-tone-up"));
    fireEvent.press(screen.getByTestId("auth-goal-lose-weight"));
    fireEvent.press(screen.getByTestId("auth-get-to-know-you-submit"));

    expect(router.push).toHaveBeenCalledWith({
      pathname: AUTH_ROUTES.moreAboutYou,
      params: {
        email: "you@example.com",
        name: "Sam",
        age: "28",
        goals: "tone-up,lose-weight",
      },
    });
  });
});
