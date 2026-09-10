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
import { ApiError } from "../../api/errors";
import type { signIn } from "../../api/auth";
import { pullSignedInCloudData, syncLocalProfileFromMe } from "../../utils/sessionHydration";

const mockSignIn = jest.fn<typeof signIn>();
const mockSyncLocalProfileFromMe = jest.fn<typeof syncLocalProfileFromMe>();

jest.mock("../../api/auth", () => ({
  signIn: (...args: Parameters<typeof signIn>) => mockSignIn(...args),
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
  password = "secret12",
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
    mockSignIn.mockResolvedValue({
      access_token: "access",
      refresh_token: "refresh",
      expires_in: 3600,
      token_type: "bearer",
      user: { id: "u1", email: "sean@example.com" },
      message: null,
    });
    mockSyncLocalProfileFromMe.mockImplementation(async (email) => {
      const nextEmail = email ?? "sean@example.com";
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

  it("goes to settings from the back button", () => {
    renderLogin();
    fireEvent.press(screen.getByLabelText("Go back"));
    expect(router.replace).toHaveBeenCalledWith("/settings");
    expect(router.back).not.toHaveBeenCalled();
  });

  it("signs in via the API and goes home when the form is valid", async () => {
    renderLogin();
    fillLogin({ email: "sean@example.com", password: "secret12" });

    const submit = screen.getByTestId("auth-login-submit");
    expect(submit.props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: false }),
    );

    fireEvent.press(submit);

    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith({
        email: "sean@example.com",
        password: "secret12",
      });
      expect(mockSyncLocalProfileFromMe).toHaveBeenCalledWith("sean@example.com");
      expect(pullSignedInCloudData).toHaveBeenCalledWith({ offerLocalMerge: true });
      expect(router.replace).toHaveBeenCalledWith("/");
    });
    expect(useProfileStore.getState().isSignedIn).toBe(true);
    expect(useProfileStore.getState().profile?.email).toBe("sean@example.com");
    expect(useProfileStore.getState().profile?.id).toBe("u1");
  });

  it("keeps the login button disabled until cloud sync finishes", async () => {
    let finishSync: () => void = () => {};
    jest.mocked(pullSignedInCloudData).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finishSync = resolve;
        }),
    );

    renderLogin();
    fillLogin({ email: "sean@example.com", password: "secret12" });
    fireEvent.press(screen.getByTestId("auth-login-submit"));

    await waitFor(() => {
      expect(pullSignedInCloudData).toHaveBeenCalledWith({
        offerLocalMerge: true,
      });
    });
    expect(screen.getByText("LOGGING IN…")).toBeTruthy();
    expect(
      screen.getByTestId("auth-login-submit").props.accessibilityState,
    ).toEqual(expect.objectContaining({ disabled: true }));
    expect(router.replace).not.toHaveBeenCalled();

    fireEvent.press(screen.getByTestId("auth-login-submit"));
    expect(mockSignIn).toHaveBeenCalledTimes(1);

    finishSync();

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/");
    });
  });

  it("shows an API error and stays on the screen", async () => {
    mockSignIn.mockRejectedValue(new ApiError(401, "Invalid login credentials"));
    renderLogin();
    fillLogin({ email: "sean@example.com", password: "wrongpass" });

    fireEvent.press(screen.getByTestId("auth-login-submit"));

    await waitFor(() => {
      expect(screen.getByTestId("auth-login-error")).toBeTruthy();
      expect(screen.getByText("Invalid login credentials")).toBeTruthy();
    });
    expect(router.replace).not.toHaveBeenCalled();
    expect(useProfileStore.getState().isSignedIn).toBe(false);
  });

  it("does not submit an incomplete form", () => {
    renderLogin();
    fillLogin({ email: "not-an-email" });

    fireEvent.press(screen.getByTestId("auth-login-submit"));

    expect(mockSignIn).not.toHaveBeenCalled();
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
