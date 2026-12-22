import { describe, it, expect, jest } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import HowToUseScreen from "../how-to-use";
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
    push: jest.fn(),
    replace: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
}));

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderHowToUse() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <HowToUseScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("HowToUseScreen", () => {
  it("renders getting started steps", () => {
    renderHowToUse();

    expect(screen.getByText("HOW TO USE")).toBeTruthy();
    expect(screen.queryByText("ABOUT TONED")).toBeNull();
    expect(screen.getByTestId("how-to-use-tour")).toBeTruthy();
    expect(screen.getByText("Build your library")).toBeTruthy();
    expect(screen.getByText("Reuse a session")).toBeTruthy();
    expect(screen.getByText("Add one training buddy")).toBeTruthy();
    expect(screen.getByText("Get support")).toBeTruthy();
    expect(screen.getByText("Log another workout")).toBeTruthy();
  });

  it("opens the get started tour", () => {
    renderHowToUse();

    fireEvent.press(screen.getByTestId("how-to-use-tour"));

    expect(router.push).toHaveBeenCalledWith("/get-started");
  });

  it("goes back when the back button is pressed", () => {
    renderHowToUse();

    fireEvent.press(screen.getByLabelText("Go back"));

    expect(router.replace).toHaveBeenCalledWith("/settings");
  });
});
