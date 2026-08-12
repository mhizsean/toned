import {
  describe,
  it,
  expect,
  jest,
  beforeEach,
  afterEach,
} from "@jest/globals";
import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import VerifyScreen from "../auth/verify";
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

function renderVerify() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <VerifyScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("VerifyScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    mockUseLocalSearchParams.mockReturnValue({ email: "you@example.com" });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows the email, timer, resend, and demo hint", () => {
    renderVerify();

    expect(screen.getByText("CHECK YOUR EMAIL")).toBeTruthy();
    expect(screen.getByText("We sent a 6-digit code to")).toBeTruthy();
    expect(screen.getByText("you@example.com")).toBeTruthy();
    expect(screen.getByText("Code expires in 5:00")).toBeTruthy();
    expect(screen.getByText("Resend code")).toBeTruthy();
    expect(screen.getByText("Demo: enter 123456 to continue")).toBeTruthy();
    expect(screen.getByTestId("auth-verify-submit").props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  });

  it("counts down the expiry timer", () => {
    renderVerify();

    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(screen.getByText("Code expires in 4:59")).toBeTruthy();
  });

  it("rejects the wrong code", () => {
    renderVerify();

    fireEvent.changeText(screen.getByTestId("auth-verify-code"), "000000");
    fireEvent.press(screen.getByTestId("auth-verify-submit"));

    expect(screen.getByText("That code isn't right")).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("accepts the demo code and continues to onboarding", () => {
    renderVerify();

    fireEvent.changeText(screen.getByTestId("auth-verify-code"), "123456");

    const submit = screen.getByTestId("auth-verify-submit");
    expect(submit.props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: false }),
    );

    fireEvent.press(submit);

    expect(router.push).toHaveBeenCalledWith({
      pathname: AUTH_ROUTES.getToKnowYou,
      params: { email: "you@example.com" },
    });
  });

  it("resets the timer when resend is pressed", () => {
    renderVerify();

    act(() => {
      jest.advanceTimersByTime(3000);
    });
    expect(screen.getByText("Code expires in 4:57")).toBeTruthy();

    fireEvent.press(screen.getByTestId("auth-verify-resend"));

    expect(screen.getByText("Code expires in 5:00")).toBeTruthy();
  });
});
