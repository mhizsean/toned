import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { Linking } from "react-native";
import { render, screen, fireEvent, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import SignUpScreen from "../auth/signup";
import { AUTH_ROUTES } from "../../constants/auth";
import { PRIVACY_POLICY_URL, TERMS_URL } from "../../constants/links";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useProfileStore } from "../../store/profileStore";
import { ApiError } from "../../api/errors";
import type { checkUsernameAvailable, signUp } from "../../api/auth";
import { pullSignedInCloudData, syncLocalProfileFromMe } from "../../utils/sessionHydration";

const mockSignUp = jest.fn<typeof signUp>();
const mockCheckUsernameAvailable = jest.fn<typeof checkUsernameAvailable>();
const mockSyncLocalProfileFromMe = jest.fn<typeof syncLocalProfileFromMe>();

jest.mock("../../api/auth", () => ({
  signUp: (...args: Parameters<typeof signUp>) => mockSignUp(...args),
  checkUsernameAvailable: (
    ...args: Parameters<typeof checkUsernameAvailable>
  ) => mockCheckUsernameAvailable(...args),
}));

jest.mock("../../utils/sessionHydration", () => ({
  syncLocalProfileFromMe: (...args: Parameters<typeof syncLocalProfileFromMe>) =>
    mockSyncLocalProfileFromMe(...args),
  pullSignedInCloudData: jest.fn(),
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
  username = "seanseun",
  password = "password1",
  confirm = "password1",
}: {
  email?: string;
  username?: string;
  password?: string;
  confirm?: string;
} = {}) {
  fireEvent.changeText(screen.getByTestId("auth-signup-email-input"), email);
  fireEvent.changeText(
    screen.getByTestId("auth-signup-username-input"),
    username,
  );
  fireEvent.changeText(
    screen.getByTestId("auth-signup-password-input"),
    password,
  );
  fireEvent.changeText(screen.getByTestId("auth-signup-confirm-input"), confirm);
}

describe("SignUpScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCheckUsernameAvailable.mockResolvedValue({
      available: true,
      reason: null,
    });
    mockSignUp.mockResolvedValue({
      access_token: null,
      refresh_token: null,
      expires_in: null,
      token_type: null,
      user: { id: "u1", email: "you@example.com" },
      message: "Check your email",
    });
    mockSyncLocalProfileFromMe.mockImplementation(async (email) => {
      const nextEmail = email ?? "you@example.com";
      await useProfileStore.getState().signIn({ email: nextEmail, id: "u1" });
      return {
        status: "ok" as const,
        user: {
          id: "u1",
          email: nextEmail,
          created_at: "2026-01-01T00:00:00Z",
        },
      };
    });
    useProfileStore.setState({
      profile: null,
      loaded: true,
      isSignedIn: false,
    });
  });

  it("renders the sign up fields", () => {
    renderSignUp();

    expect(screen.getByPlaceholderText("your@email.com")).toBeTruthy();
    expect(screen.getByPlaceholderText("your_handle")).toBeTruthy();
    expect(screen.getByPlaceholderText("At least 8 characters")).toBeTruthy();
    expect(screen.getByPlaceholderText("Repeat your password")).toBeTruthy();
    expect(screen.getByTestId("auth-signup-submit").props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  });

  it("goes to settings from the back button", () => {
    renderSignUp();
    fireEvent.press(screen.getByLabelText("Go back"));
    expect(router.replace).toHaveBeenCalledWith("/settings");
    expect(router.back).not.toHaveBeenCalled();
  });

  it("opens terms and privacy from the agreement line", () => {
    const spy = jest
      .spyOn(Linking, "openURL")
      .mockResolvedValue(undefined as never);
    renderSignUp();

    expect(screen.getByTestId("auth-signup-legal")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Terms"));
    fireEvent.press(screen.getByLabelText("Privacy Policy"));

    expect(spy).toHaveBeenCalledWith(TERMS_URL);
    expect(spy).toHaveBeenCalledWith(PRIVACY_POLICY_URL);
    spy.mockRestore();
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

  it("calls signup and goes to verify when confirmation is required", async () => {
    renderSignUp();
    fillSignUp();

    await waitFor(() => {
      expect(mockCheckUsernameAvailable).toHaveBeenCalledWith(
        "seanseun",
        expect.any(AbortSignal),
      );
      expect(
        screen.getByTestId("auth-signup-submit").props.accessibilityState,
      ).toEqual(expect.objectContaining({ disabled: false }));
    });
    expect(screen.getByText("Username is available")).toBeTruthy();

    fireEvent.press(screen.getByTestId("auth-signup-submit"));

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith({
        email: "you@example.com",
        password: "password1",
        username: "seanseun",
      });
      expect(router.push).toHaveBeenCalledWith({
        pathname: AUTH_ROUTES.verify,
        params: { email: "you@example.com", username: "seanseun" },
      });
    });
  });

  it("skips verify and starts onboarding when a session is returned", async () => {
    mockSignUp.mockResolvedValue({
      access_token: "access",
      refresh_token: "refresh",
      expires_in: 3600,
      token_type: "bearer",
      user: { id: "u1", email: "you@example.com" },
      message: null,
    });
    renderSignUp();
    fillSignUp();
    await waitFor(() => {
      expect(
        screen.getByTestId("auth-signup-submit").props.accessibilityState,
      ).toEqual(expect.objectContaining({ disabled: false }));
    });
    fireEvent.press(screen.getByTestId("auth-signup-submit"));

    await waitFor(() => {
      expect(router.push).toHaveBeenCalledWith({
        pathname: AUTH_ROUTES.getToKnowYou,
        params: { email: "you@example.com" },
      });
    });
    expect(mockSyncLocalProfileFromMe).toHaveBeenCalledWith("you@example.com");
    expect(pullSignedInCloudData).toHaveBeenCalledWith({ offerLocalMerge: true });
    expect(useProfileStore.getState().isSignedIn).toBe(true);
  });

  it("shows an API error on failure", async () => {
    mockSignUp.mockRejectedValue(new ApiError(400, "User already registered"));
    renderSignUp();
    fillSignUp();
    await waitFor(() => {
      expect(
        screen.getByTestId("auth-signup-submit").props.accessibilityState,
      ).toEqual(expect.objectContaining({ disabled: false }));
    });
    fireEvent.press(screen.getByTestId("auth-signup-submit"));

    await waitFor(() => {
      expect(screen.getByText("User already registered")).toBeTruthy();
    });
    expect(router.push).not.toHaveBeenCalled();
  });

  it("does not submit an incomplete form", () => {
    renderSignUp();
    fillSignUp({ email: "not-an-email" });

    fireEvent.press(screen.getByTestId("auth-signup-submit"));

    expect(mockSignUp).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("blocks signup when the username is taken", async () => {
    mockCheckUsernameAvailable.mockResolvedValue({
      available: false,
      reason: "That username is taken",
    });
    renderSignUp();
    fillSignUp();

    await waitFor(() => {
      expect(screen.getByText("That username is taken")).toBeTruthy();
    });
    expect(screen.getByTestId("auth-signup-submit").props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );

    fireEvent.press(screen.getByTestId("auth-signup-submit"));
    expect(mockSignUp).not.toHaveBeenCalled();
  });
});
