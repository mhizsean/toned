import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import SignUpScreen from "../auth/signup";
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
}));

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderSignUp() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <SignUpScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

function fillSignUp({
  email = "you@example.com",
  password = "password1",
  confirm = "password1",
}: {
  email?: string;
  password?: string;
  confirm?: string;
} = {}) {
  fireEvent.changeText(screen.getByTestId("auth-signup-email-input"), email);
  fireEvent.changeText(
    screen.getByTestId("auth-signup-password-input"),
    password,
  );
  fireEvent.changeText(screen.getByTestId("auth-signup-confirm-input"), confirm);
}

describe("SignUpScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the sign up fields", () => {
    renderSignUp();

    expect(screen.getByPlaceholderText("your@email.com")).toBeTruthy();
    expect(screen.getByPlaceholderText("At least 8 characters")).toBeTruthy();
    expect(screen.getByPlaceholderText("Repeat your password")).toBeTruthy();
    expect(screen.getByTestId("auth-signup-submit").props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  });

  it("shows password strength as the user types", () => {
    renderSignUp();

    expect(screen.queryByTestId("password-strength")).toBeNull();

    fireEvent.changeText(
      screen.getByTestId("auth-signup-password-input"),
      "abc",
    );
    expect(screen.getByText("Weak")).toBeTruthy();

    fireEvent.changeText(
      screen.getByTestId("auth-signup-password-input"),
      "abcdefgh",
    );
    expect(screen.getByText("Moderate")).toBeTruthy();

    fireEvent.changeText(
      screen.getByTestId("auth-signup-password-input"),
      "Abcdefg1",
    );
    expect(screen.getByText("Strong")).toBeTruthy();
  });

  it("shows an error when confirm password does not match", () => {
    renderSignUp();
    fillSignUp({ confirm: "different" });

    expect(screen.getByText("Passwords do not match")).toBeTruthy();
    expect(screen.getByTestId("auth-signup-submit").props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  });

  it("enables create account and goes to verify when the form is valid", () => {
    renderSignUp();
    fillSignUp();

    const submit = screen.getByTestId("auth-signup-submit");
    expect(submit.props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: false }),
    );

    fireEvent.press(submit);

    expect(router.push).toHaveBeenCalledWith({
      pathname: AUTH_ROUTES.verify,
      params: { email: "you@example.com" },
    });
  });

  it("does not submit an incomplete form", () => {
    renderSignUp();
    fillSignUp({ email: "not-an-email" });

    fireEvent.press(screen.getByTestId("auth-signup-submit"));

    expect(router.push).not.toHaveBeenCalled();
  });
});
