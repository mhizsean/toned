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
  it("renders the about copy and getting started steps", () => {
    renderHowToUse();

    expect(screen.getByText("HOW TO USE")).toBeTruthy();
    expect(screen.getByText("ABOUT TONED")).toBeTruthy();
    expect(screen.getByText(/Toned is a workout app for planning your training week/)).toBeTruthy();
    expect(screen.getByText("Build your library")).toBeTruthy();
    expect(screen.getByText("Log another workout")).toBeTruthy();
    expect(screen.getByText("Review progress")).toBeTruthy();
  });

  it("goes back when the back button is pressed", () => {
    renderHowToUse();

    fireEvent.press(screen.getByLabelText("Go back"));

    expect(router.back).toHaveBeenCalled();
  });
});
