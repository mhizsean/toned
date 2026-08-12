import { describe, it, expect, jest } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import SettingsScreen from "../settings";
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
    push: jest.fn(),
    back: jest.fn(),
  },
}));

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderSettings() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <SettingsScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("SettingsScreen auth actions", () => {
  it("opens sign up from the account card", () => {
    renderSettings();

    fireEvent.press(screen.getByTestId("settings-sign-up"));

    expect(router.push).toHaveBeenCalledWith(AUTH_ROUTES.signup);
  });

  it("opens login from the account card", () => {
    renderSettings();

    fireEvent.press(screen.getByTestId("settings-log-in"));

    expect(router.push).toHaveBeenCalledWith(AUTH_ROUTES.login);
  });
});
