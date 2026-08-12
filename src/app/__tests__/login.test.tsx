import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import LoginScreen from "../auth/login";
import { AUTH_ROUTES } from "../../constants/auth";
import { useProfileStore } from "../../store/profileStore";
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
  useLocalSearchParams: jest.fn(() => ({})),
}));

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderLogin() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <LoginScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

function fillLogin({
  email = "you@example.com",
  password = "secret",
}: {
  email?: string;
  password?: string;
} = {}) {
  fireEvent.changeText(screen.getByTestId("auth-login-email-input"), email);
  fireEvent.changeText(
    screen.getByTestId("auth-login-password-input"),
    password,
  );
}

describe("LoginScreen", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    useProfileStore.setState({
      profile: null,
      loaded: false,
      isSignedIn: false,
    });
  });

  it("renders the login fields and forgot password link", () => {
    renderLogin();

    expect(screen.getByPlaceholderText("your@email.com")).toBeTruthy();
    expect(screen.getByPlaceholderText("Your password")).toBeTruthy();
    expect(screen.getByText("Forgot password?")).toBeTruthy();
    expect(screen.getByTestId("auth-login-submit").props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  });

  it("signs in and goes home when the form is valid", async () => {
    renderLogin();
    fillLogin({ email: "sean@example.com" });

    const submit = screen.getByTestId("auth-login-submit");
    expect(submit.props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: false }),
    );

    fireEvent.press(submit);

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/");
    });
    expect(useProfileStore.getState().isSignedIn).toBe(true);
    expect(useProfileStore.getState().profile?.email).toBe("sean@example.com");
    expect(useProfileStore.getState().profile?.name).toBe("Sean");
  });

  it("does not submit an incomplete form", () => {
    renderLogin();
    fillLogin({ email: "not-an-email" });

    fireEvent.press(screen.getByTestId("auth-login-submit"));

    expect(router.replace).not.toHaveBeenCalled();
    expect(useProfileStore.getState().isSignedIn).toBe(false);
  });

  it("opens the forgot password screen", () => {
    renderLogin();
    fireEvent.changeText(
      screen.getByTestId("auth-login-email-input"),
      "sean@example.com",
    );

    fireEvent.press(screen.getByTestId("auth-login-forgot"));

    expect(router.push).toHaveBeenCalledWith({
      pathname: AUTH_ROUTES.forgotPassword,
      params: { email: "sean@example.com" },
    });
  });
});
