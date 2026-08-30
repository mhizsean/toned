import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import NewPasswordScreen from "../auth/new-password";
import { AUTH_ROUTES } from "../../constants/auth";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { resetPassword } from "../../api/auth";
import type { clearAuthTokens } from "../../api/tokenStorage";

const mockResetPassword = jest.fn<typeof resetPassword>();
const mockClearAuthTokens = jest.fn<typeof clearAuthTokens>();

jest.mock("../../api/auth", () => ({
  resetPassword: (...args: Parameters<typeof resetPassword>) =>
    mockResetPassword(...args),
}));

jest.mock("../../api/tokenStorage", () => ({
  clearAuthTokens: (...args: Parameters<typeof clearAuthTokens>) =>
    mockClearAuthTokens(...args),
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

function renderNewPassword() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <NewPasswordScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("NewPasswordScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseLocalSearchParams.mockReturnValue({ email: "you@example.com" });
    mockResetPassword.mockResolvedValue({ message: "Password updated" });
    mockClearAuthTokens.mockResolvedValue(undefined);
  });

  it("keeps update disabled until passwords match and are long enough", () => {
    renderNewPassword();

    expect(
      screen.getByTestId("auth-new-password-submit").props.accessibilityState,
    ).toEqual(expect.objectContaining({ disabled: true }));

    fireEvent.changeText(
      screen.getByTestId("auth-new-password-new-input"),
      "newpass12",
    );
    fireEvent.changeText(
      screen.getByTestId("auth-new-password-confirm-input"),
      "different",
    );
    expect(screen.getByText("Passwords do not match")).toBeTruthy();

    fireEvent.changeText(
      screen.getByTestId("auth-new-password-confirm-input"),
      "newpass12",
    );

    expect(
      screen.getByTestId("auth-new-password-submit").props.accessibilityState,
    ).toEqual(expect.objectContaining({ disabled: false }));
  });

  it("updates the password via the API then returns to login", async () => {
    renderNewPassword();

    fireEvent.changeText(
      screen.getByTestId("auth-new-password-new-input"),
      "newpass12",
    );
    fireEvent.changeText(
      screen.getByTestId("auth-new-password-confirm-input"),
      "newpass12",
    );
    fireEvent.press(screen.getByTestId("auth-new-password-submit"));

    await waitFor(() => {
      expect(mockResetPassword).toHaveBeenCalledWith({ password: "newpass12" });
      expect(mockClearAuthTokens).toHaveBeenCalled();
      expect(router.replace).toHaveBeenCalledWith({
        pathname: AUTH_ROUTES.login,
        params: { email: "you@example.com" },
      });
    });
  });
});
