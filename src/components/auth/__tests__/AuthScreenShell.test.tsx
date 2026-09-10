import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { Text } from "react-native";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import AuthScreenShell from "../AuthScreenShell";
import { ThemeProvider } from "../../../context/ThemeContext";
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

function renderShell(
  props: Partial<React.ComponentProps<typeof AuthScreenShell>> = {},
) {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <AuthScreenShell title="CREATE ACCOUNT" {...props} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("AuthScreenShell", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the title, subtitle, and back button", () => {
    renderShell({ subtitle: "Join Toned. Train smarter." });

    expect(screen.getByText("CREATE ACCOUNT")).toBeTruthy();
    expect(screen.getByText("Join Toned. Train smarter.")).toBeTruthy();
    expect(screen.getByLabelText("Go back")).toBeTruthy();
  });

  it("renders accent text under the subtitle", () => {
    renderShell({
      subtitle: "We sent a 6-digit code to",
      accentText: "you@example.com",
    });

    expect(screen.getByText("you@example.com")).toBeTruthy();
  });

  it("goes back when the back button is pressed", () => {
    renderShell();

    fireEvent.press(screen.getByLabelText("Go back"));

    expect(router.back).toHaveBeenCalled();
  });

  it("uses a custom back handler when provided", () => {
    const onBack = jest.fn();
    renderShell({ onBack });

    fireEvent.press(screen.getByLabelText("Go back"));

    expect(onBack).toHaveBeenCalled();
    expect(router.back).not.toHaveBeenCalled();
  });

  it("hides the back button when showBack is false", () => {
    renderShell({ showBack: false });

    expect(screen.queryByLabelText("Go back")).toBeNull();
  });

  it("renders a step progress indicator", () => {
    renderShell({
      showBack: false,
      progress: { current: 1, total: 2 },
    });

    expect(screen.getByText("Step 1 of 2")).toBeTruthy();
    expect(screen.getByTestId("auth-progress")).toBeTruthy();
  });

  it("renders cta and footer slots", () => {
    renderShell({
      cta: <Text>CREATE ACCOUNT →</Text>,
      footer: <Text>Already have an account?</Text>,
    });

    expect(screen.getByText("CREATE ACCOUNT →")).toBeTruthy();
    expect(screen.getByText("Already have an account?")).toBeTruthy();
  });
});
