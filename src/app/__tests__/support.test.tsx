import { describe, it, expect, jest } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import SupportScreen from "../support";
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
    canGoBack: jest.fn(() => true),
  },
}));

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderSupport() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <SupportScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("SupportScreen", () => {
  it("renders the support header", () => {
    renderSupport();

    expect(screen.getByText("SUPPORT")).toBeTruthy();
    expect(screen.getByText("QUESTIONS, BUGS, FEEDBACK")).toBeTruthy();
  });

  it("goes back when the back button is pressed", () => {
    renderSupport();

    fireEvent.press(screen.getByLabelText("Go back"));

    expect(router.replace).toHaveBeenCalledWith("/settings");
  });
});
