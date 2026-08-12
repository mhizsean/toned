import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import ResetVerifyScreen from "../auth/reset-verify";
import { AUTH_ROUTES } from "../../constants/auth";
import { DEMO_OTP } from "../../utils/otp";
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
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows the email and continues with the demo code", () => {
    renderResetVerify();

    expect(screen.getByText("you@example.com")).toBeTruthy();
    expect(
      screen.getByTestId("auth-reset-verify-submit").props.accessibilityState,
    ).toEqual(expect.objectContaining({ disabled: true }));

    fireEvent.changeText(
      screen.getByTestId("auth-reset-verify-code"),
      DEMO_OTP,
    );
    fireEvent.press(screen.getByTestId("auth-reset-verify-submit"));

    expect(router.push).toHaveBeenCalledWith({
      pathname: AUTH_ROUTES.newPassword,
      params: { email: "you@example.com" },
    });
  });

  it("shows an error for the wrong code", () => {
    renderResetVerify();

    fireEvent.changeText(
      screen.getByTestId("auth-reset-verify-code"),
      "000000",
    );
    fireEvent.press(screen.getByTestId("auth-reset-verify-submit"));

    expect(screen.getByText("That code isn't right")).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("resets the timer when resend is pressed", () => {
    renderResetVerify();

    act(() => {
      jest.advanceTimersByTime(60_000);
    });
    fireEvent.press(screen.getByTestId("auth-reset-verify-resend"));

    expect(screen.getByText(/Code expires in 5:00/)).toBeTruthy();
  });
});
