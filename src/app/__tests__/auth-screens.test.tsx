import { describe, it, expect, jest } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import SignUpScreen from "../auth/signup";
import LoginScreen from "../auth/login";
import VerifyScreen from "../auth/verify";
import GetToKnowYouScreen from "../auth/get-to-know-you";
import MoreAboutYouScreen from "../auth/more-about-you";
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
    canGoBack: jest.fn(() => true),
  },
  useLocalSearchParams: jest.fn(() => ({})),
}));

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderScreen(ui: React.ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>{ui}</ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("auth screens", () => {
  it("renders sign up chrome without social login", () => {
    renderScreen(<SignUpScreen />);

    expect(screen.getByTestId("auth-signup")).toBeTruthy();
    expect(screen.getByText("CREATE ACCOUNT")).toBeTruthy();
    expect(screen.getByText("Join Toned. Train smarter.")).toBeTruthy();
    expect(screen.getByText("CREATE ACCOUNT →")).toBeTruthy();
    expect(screen.getByText("Already have an account?")).toBeTruthy();
    expect(screen.queryByText("Google")).toBeNull();
    expect(screen.queryByText("Apple")).toBeNull();
    expect(screen.queryByText("or continue with")).toBeNull();
  });

  it("pushes login from the sign up footer", () => {
    renderScreen(<SignUpScreen />);

    fireEvent.press(screen.getByTestId("auth-signup-login-link"));

    expect(router.push).toHaveBeenCalledWith(AUTH_ROUTES.login);
  });

  it("renders login chrome without social login", () => {
    renderScreen(<LoginScreen />);

    expect(screen.getByTestId("auth-login")).toBeTruthy();
    expect(screen.getByText("WELCOME BACK")).toBeTruthy();
    expect(screen.getByText("Good to have you back.")).toBeTruthy();
    expect(screen.getByText("LOG IN →")).toBeTruthy();
    expect(screen.getByText("Don't have an account?")).toBeTruthy();
    expect(screen.queryByText("Google")).toBeNull();
    expect(screen.queryByText("Apple")).toBeNull();
    expect(screen.queryByText("or continue with")).toBeNull();
  });

  it("pushes sign up from the login footer", () => {
    renderScreen(<LoginScreen />);

    fireEvent.press(screen.getByTestId("auth-login-signup-link"));

    expect(router.push).toHaveBeenCalledWith(AUTH_ROUTES.signup);
  });

  it("renders the verification shell", () => {
    renderScreen(<VerifyScreen />);

    expect(screen.getByTestId("auth-verify")).toBeTruthy();
    expect(screen.getByText("CHECK YOUR EMAIL")).toBeTruthy();
    expect(screen.getByText("We sent a 6-digit code to")).toBeTruthy();
    expect(screen.getByText("VERIFY →")).toBeTruthy();
    expect(screen.getByText("Demo: enter 123456 to continue")).toBeTruthy();
  });

  it("renders onboarding step 1 with progress", () => {
    renderScreen(<GetToKnowYouScreen />);

    expect(screen.getByTestId("auth-get-to-know-you")).toBeTruthy();
    expect(screen.getByText("LET'S GET TO KNOW YOU")).toBeTruthy();
    expect(
      screen.getByText("We'll use this later to suggest training that fits you."),
    ).toBeTruthy();
    expect(screen.getByText("Step 1 of 2")).toBeTruthy();
    expect(screen.getByText("NEXT →")).toBeTruthy();
    expect(screen.queryByLabelText("Go back")).toBeNull();
  });

  it("renders onboarding step 2 with progress", () => {
    renderScreen(<MoreAboutYouScreen />);

    expect(screen.getByTestId("auth-more-about-you")).toBeTruthy();
    expect(screen.getByText("A BIT MORE ABOUT YOU")).toBeTruthy();
    expect(
      screen.getByText(
        "Optional. We'll use this later to size your week and skip what doesn't suit you.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Step 2 of 2")).toBeTruthy();
    expect(screen.getByText("LET'S GO →")).toBeTruthy();
    expect(screen.getByText("Skip for now")).toBeTruthy();
  });
});
