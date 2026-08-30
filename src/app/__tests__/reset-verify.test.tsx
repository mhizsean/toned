import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import React from "react";
import {
  render,
  screen,
  fireEvent,
  act,
  waitFor,
} from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import ResetVerifyScreen from "../auth/reset-verify";
import { AUTH_ROUTES } from "../../constants/auth";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ApiError } from "../../api/errors";
import type { verifyOtp, forgotPassword } from "../../api/auth";

const mockVerifyOtp = jest.fn<typeof verifyOtp>();
const mockForgotPassword = jest.fn<typeof forgotPassword>();

jest.mock("../../api/auth", () => ({
  verifyOtp: (...args: Parameters<typeof verifyOtp>) => mockVerifyOtp(...args),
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

function renderResetVerify() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <ResetVerifyScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("ResetVerifyScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    mockUseLocalSearchParams.mockReturnValue({ email: "you@example.com" });
    mockVerifyOtp.mockResolvedValue({
      access_token: "recovery",
      refresh_token: "r",
      expires_in: 3600,
      token_type: "bearer",
      user: { id: "u1", email: "you@example.com" },
      message: null,
    });
    mockForgotPassword.mockResolvedValue({ message: "sent" });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("verifies a recovery code and continues", async () => {
    renderResetVerify();

    expect(screen.getByText("you@example.com")).toBeTruthy();
    expect(
      screen.getByTestId("auth-reset-verify-submit").props.accessibilityState,
    ).toEqual(expect.objectContaining({ disabled: true }));

    fireEvent.changeText(
      screen.getByTestId("auth-reset-verify-code"),
      "654321",
    );
    fireEvent.press(screen.getByTestId("auth-reset-verify-submit"));

    await waitFor(() => {
      expect(mockVerifyOtp).toHaveBeenCalledWith({
        email: "you@example.com",
        token: "654321",
        type: "recovery",
      });
      expect(router.push).toHaveBeenCalledWith({
        pathname: AUTH_ROUTES.newPassword,
        params: { email: "you@example.com" },
      });
    });
  });

  it("shows the backend notice including the dev OTP", () => {
    mockUseLocalSearchParams.mockReturnValue({
      email: "you@example.com",
      notice: "Dev OTP enabled — email not sent. Enter code 000000.",
    });
    renderResetVerify();

    expect(
      screen.getByText("Dev OTP enabled — email not sent. Enter code 000000."),
    ).toBeTruthy();
  });

  it("shows an error for the wrong code", async () => {
    mockVerifyOtp.mockRejectedValue(new ApiError(400, "That code isn't right"));
    renderResetVerify();

    fireEvent.changeText(
      screen.getByTestId("auth-reset-verify-code"),
      "000000",
    );
    fireEvent.press(screen.getByTestId("auth-reset-verify-submit"));

    await waitFor(() => {
      expect(screen.getByText("That code isn't right")).toBeTruthy();
    });
    expect(router.push).not.toHaveBeenCalled();
  });

  it("resends via forgot-password and resets the timer", async () => {
    renderResetVerify();

    act(() => {
      jest.advanceTimersByTime(60_000);
    });
    fireEvent.press(screen.getByTestId("auth-reset-verify-resend"));

    await waitFor(() => {
      expect(mockForgotPassword).toHaveBeenCalledWith({
        email: "you@example.com",
      });
      expect(screen.getByText(/Code expires in 5:00/)).toBeTruthy();
    });
  });
});
