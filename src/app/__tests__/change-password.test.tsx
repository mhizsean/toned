import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { Alert } from "react-native";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import ChangePasswordScreen from "../auth/change-password";
import { AUTH_ROUTES } from "../../constants/auth";
import { useProfileStore } from "../../store/profileStore";
import { EMPTY_PROFILE } from "../../types/profile";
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

function renderChangePassword() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <ChangePasswordScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("ChangePasswordScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useProfileStore.setState({
      isSignedIn: true,
      loaded: true,
      profile: {
        ...EMPTY_PROFILE,
        name: "Sean",
        email: "sean@example.com",
      },
    });
  });

  it("requires current and new matching passwords", () => {
    renderChangePassword();

    expect(
      screen.getByTestId("auth-change-password-submit").props.accessibilityState,
    ).toEqual(expect.objectContaining({ disabled: true }));

    fireEvent.changeText(
      screen.getByTestId("auth-change-password-current-input"),
      "oldpass12",
    );
    fireEvent.changeText(
      screen.getByTestId("auth-change-password-new-input"),
      "newpass12",
    );
    fireEvent.changeText(
      screen.getByTestId("auth-change-password-confirm-input"),
      "newpass12",
    );

    expect(
      screen.getByTestId("auth-change-password-submit").props.accessibilityState,
    ).toEqual(expect.objectContaining({ disabled: false }));
  });

  it("links to forgot password with the account email", () => {
    renderChangePassword();

    fireEvent.press(screen.getByTestId("auth-change-password-forgot"));

    expect(router.push).toHaveBeenCalledWith({
      pathname: AUTH_ROUTES.forgotPassword,
      params: { email: "sean@example.com" },
    });
  });

  it("shows a success alert and goes back", () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation((_t, _m, buttons) => {
      buttons?.[0]?.onPress?.();
    });
    renderChangePassword();

    fireEvent.changeText(
      screen.getByTestId("auth-change-password-current-input"),
      "oldpass12",
    );
    fireEvent.changeText(
      screen.getByTestId("auth-change-password-new-input"),
      "newpass12",
    );
    fireEvent.changeText(
      screen.getByTestId("auth-change-password-confirm-input"),
      "newpass12",
    );
    fireEvent.press(screen.getByTestId("auth-change-password-submit"));

    expect(alert).toHaveBeenCalledWith(
      "Password updated",
      "Your password has been changed.",
      expect.any(Array),
    );
    expect(router.back).toHaveBeenCalled();
    alert.mockRestore();
  });
});
