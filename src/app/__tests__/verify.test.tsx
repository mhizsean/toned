import {
  describe,
  it,
  expect,
  jest,
  beforeEach,
  afterEach,
} from "@jest/globals";
import React from "react";
import {
  render,
  screen,
  fireEvent,
  act,
  waitFor,
} from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import VerifyScreen from "../auth/verify";
import { AUTH_ROUTES } from "../../constants/auth";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useProfileStore } from "../../store/profileStore";
import { ApiError } from "../../api/errors";
import type { verifyOtp, resendOtp } from "../../api/auth";
import { pullSignedInCloudData, syncLocalProfileFromMe } from "../../utils/sessionHydration";

const mockVerifyOtp = jest.fn<typeof verifyOtp>();
const mockResendOtp = jest.fn<typeof resendOtp>();
const mockSyncLocalProfileFromMe = jest.fn<typeof syncLocalProfileFromMe>();

jest.mock("../../api/auth", () => ({
  verifyOtp: (...args: Parameters<typeof verifyOtp>) => mockVerifyOtp(...args),
  resendOtp: (...args: Parameters<typeof resendOtp>) => mockResendOtp(...args),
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
    mockVerifyOtp.mockResolvedValue({
      access_token: "access",
      refresh_token: "refresh",
      expires_in: 3600,
      token_type: "bearer",
      user: { id: "u1", email: "you@example.com" },
      message: null,
    });
    mockResendOtp.mockResolvedValue({ message: "sent" });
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

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows the email, timer, and resend", () => {
    renderVerify();

    expect(screen.getByText("CHECK YOUR EMAIL")).toBeTruthy();
    expect(screen.getByText("We sent a 6-digit code to")).toBeTruthy();
    expect(screen.getByText("you@example.com")).toBeTruthy();
    expect(screen.getByText("Code expires in 5:00")).toBeTruthy();
    expect(screen.getByText("Resend code")).toBeTruthy();
    expect(screen.queryByText(/Demo:/)).toBeNull();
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

  it("shows an API error for a bad code", async () => {
    mockVerifyOtp.mockRejectedValue(new ApiError(400, "That code isn't right"));
    renderVerify();

    fireEvent.changeText(screen.getByTestId("auth-verify-code"), "000000");
    fireEvent.press(screen.getByTestId("auth-verify-submit"));

    await waitFor(() => {
      expect(screen.getByText("That code isn't right")).toBeTruthy();
    });
    expect(router.push).not.toHaveBeenCalled();
  });

  it("verifies via the API and continues to onboarding", async () => {
    renderVerify();

    fireEvent.changeText(screen.getByTestId("auth-verify-code"), "654321");

    const submit = screen.getByTestId("auth-verify-submit");
    expect(submit.props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: false }),
    );

    fireEvent.press(submit);

    await waitFor(() => {
      expect(mockVerifyOtp).toHaveBeenCalledWith({
        email: "you@example.com",
        token: "654321",
        type: "signup",
      });
      expect(mockSyncLocalProfileFromMe).toHaveBeenCalledWith("you@example.com");
      expect(pullSignedInCloudData).toHaveBeenCalledWith({ offerLocalMerge: true });
      expect(router.push).toHaveBeenCalledWith({
        pathname: AUTH_ROUTES.getToKnowYou,
        params: { email: "you@example.com" },
      });
    });
    expect(useProfileStore.getState().isSignedIn).toBe(true);
  });

  it("resends a code and resets the timer", async () => {
    renderVerify();

    act(() => {
      jest.advanceTimersByTime(3000);
    });
    expect(screen.getByText("Code expires in 4:57")).toBeTruthy();

    fireEvent.press(screen.getByTestId("auth-verify-resend"));

    await waitFor(() => {
      expect(mockResendOtp).toHaveBeenCalledWith({
        email: "you@example.com",
        type: "signup",
      });
      expect(screen.getByText("Code expires in 5:00")).toBeTruthy();
    });
  });
});
