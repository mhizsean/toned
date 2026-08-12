import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import MoreAboutYouScreen from "../auth/more-about-you";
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
  },
}));

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderScreen() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <MoreAboutYouScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("MoreAboutYouScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders frequency, experience, and optional limitations", () => {
    renderScreen();

    expect(screen.getByText("HOW OFTEN DO YOU WORK OUT?")).toBeTruthy();
    expect(screen.getByText("1-2x")).toBeTruthy();
    expect(screen.getByText("3-4x")).toBeTruthy();
    expect(screen.getByText("5-6x")).toBeTruthy();
    expect(screen.getByText("Daily")).toBeTruthy();
    expect(screen.getByText("EXPERIENCE LEVEL")).toBeTruthy();
    expect(screen.getByText("Beginner")).toBeTruthy();
    expect(screen.getByText("Intermediate")).toBeTruthy();
    expect(screen.getByText("Advanced")).toBeTruthy();
    expect(
      screen.getByPlaceholderText("e.g. Lower back pain, knee issues"),
    ).toBeTruthy();
    expect(screen.getByText("Optional")).toBeTruthy();
    expect(screen.getByText("Skip for now")).toBeTruthy();
    expect(
      screen.getByTestId("auth-more-about-you-submit").props.accessibilityState,
    ).toEqual(expect.objectContaining({ disabled: false }));
  });

  it("selects workout frequency and experience", () => {
    renderScreen();

    fireEvent.press(screen.getByTestId("auth-frequency-3-4x"));
    fireEvent.press(screen.getByTestId("auth-experience-intermediate"));

    expect(
      screen.getByTestId("auth-frequency-3-4x").props.accessibilityState,
    ).toEqual(expect.objectContaining({ selected: true }));
    expect(
      screen.getByTestId("auth-frequency-daily").props.accessibilityState,
    ).toEqual(expect.objectContaining({ selected: false }));
    expect(
      screen.getByTestId("auth-experience-intermediate").props
        .accessibilityState,
    ).toEqual(expect.objectContaining({ selected: true }));
  });

  it("goes home when let's go is pressed", () => {
    renderScreen();

    fireEvent.press(screen.getByTestId("auth-frequency-daily"));
    fireEvent.changeText(
      screen.getByTestId("auth-onboarding-limitations-input"),
      "Knee issues",
    );
    fireEvent.press(screen.getByTestId("auth-more-about-you-submit"));

    expect(router.replace).toHaveBeenCalledWith("/");
  });

  it("goes home when skip for now is pressed", () => {
    renderScreen();

    fireEvent.press(screen.getByTestId("auth-more-about-you-skip"));

    expect(router.replace).toHaveBeenCalledWith("/");
  });
});
