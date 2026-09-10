import { describe, it, expect, jest } from "@jest/globals";
import React from "react";
import { Linking } from "react-native";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import AboutScreen from "../about";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { MZSN_SITE_URL } from "../../constants/links";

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

function renderAbout() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <AboutScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("AboutScreen", () => {
  it("renders the about copy", () => {
    renderAbout();

    expect(screen.getByText("ABOUT TONED")).toBeTruthy();
    expect(screen.getByLabelText("MZSN")).toBeTruthy();
    expect(screen.getByText(/currently free/)).toBeTruthy();
  });

  it("opens mzsn.app from the MZSN link", () => {
    const spy = jest
      .spyOn(Linking, "openURL")
      .mockResolvedValue(undefined as never);
    renderAbout();
    fireEvent.press(screen.getByLabelText("MZSN"));
    expect(spy).toHaveBeenCalledWith(MZSN_SITE_URL);
    spy.mockRestore();
  });

  it("goes back when the back button is pressed", () => {
    renderAbout();

    fireEvent.press(screen.getByLabelText("Go back"));

    expect(router.replace).toHaveBeenCalledWith("/settings");
  });
});
