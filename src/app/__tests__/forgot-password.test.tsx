import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import ForgotPasswordScreen from "../auth/forgot-password";
import { AUTH_ROUTES } from "../../constants/auth";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { forgotPassword } from "../../api/auth";

const mockForgotPassword = jest.fn<typeof forgotPassword>();

jest.mock("../../api/auth", () => ({
  forgotPassword: (...args: Parameters<typeof forgotPassword>) =>
    mockForgotPassword(...args),
}));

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

function renderForgot() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <ForgotPasswordScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("ForgotPasswordScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseLocalSearchParams.mockReturnValue({});
    mockForgotPassword.mockResolvedValue({ message: "sent" });
  });

  it("keeps send disabled until the email is valid", () => {
    renderForgot();

    expect(
      screen.getByTestId("auth-forgot-submit").props.accessibilityState,
    ).toEqual(expect.objectContaining({ disabled: true }));

    fireEvent.changeText(
      screen.getByTestId("auth-forgot-email-input"),
      "you@example.com",
    );

    expect(
      screen.getByTestId("auth-forgot-submit").props.accessibilityState,
    ).toEqual(expect.objectContaining({ disabled: false }));
  });

  it("prefills email from route params", () => {
    mockUseLocalSearchParams.mockReturnValue({ email: "sean@example.com" });
    renderForgot();

    expect(screen.getByDisplayValue("sean@example.com")).toBeTruthy();
  });

  it("sends a reset email then opens reset verify", async () => {
    renderForgot();

    fireEvent.changeText(
      screen.getByTestId("auth-forgot-email-input"),
      "you@example.com",
    );
    fireEvent.press(screen.getByTestId("auth-forgot-submit"));

    await waitFor(() => {
      expect(mockForgotPassword).toHaveBeenCalledWith({
        email: "you@example.com",
      });
      expect(router.push).toHaveBeenCalledWith({
        pathname: AUTH_ROUTES.resetVerify,
        params: {
          email: "you@example.com",
          notice: "sent",
        },
      });
    });
  });
});
