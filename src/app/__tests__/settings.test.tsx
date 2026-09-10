import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { Linking } from "react-native";
import { render, screen, fireEvent, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import SettingsScreen from "../settings";
import { AUTH_ROUTES, PROFILE_ROUTES } from "../../constants/auth";
import { TERMS_URL } from "../../constants/links";
import { useProfileStore } from "../../store/profileStore";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { EMPTY_PROFILE } from "../../types/profile";
import type { logout, deleteAccount, resetCloudData } from "../../api/auth";
import { confirmDestructive } from "../../utils/alerts";
import { useWorkoutStore } from "../../store/workoutStore";
import { useSessionTemplateStore } from "../../store/sessionTemplateStore";
import { useWeightLogStore } from "../../store/weightLogStore";

const mockLogout = jest.fn<typeof logout>();
const mockDeleteAccount = jest.fn<typeof deleteAccount>();
const mockResetCloudData = jest.fn<typeof resetCloudData>();

jest.mock("../../api/auth", () => ({
  logout: (...args: Parameters<typeof logout>) => mockLogout(...args),
  deleteAccount: (...args: Parameters<typeof deleteAccount>) =>
    mockDeleteAccount(...args),
  resetCloudData: (...args: Parameters<typeof resetCloudData>) =>
    mockResetCloudData(...args),
}));

jest.mock("../../utils/exerciseCatalogue", () => ({
  refreshCatalogueForCurrentUser: jest.fn(),
}));

jest.mock("../../utils/alerts", () => ({
  confirmDestructive: jest.fn(),
  confirmDeleteCustomExercise: jest.fn(),
  promptSignIn: jest.fn(() => true),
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
    push: jest.fn(),
    back: jest.fn(),
  },
}));

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderSettings() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <SettingsScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

const SIGNED_IN_PROFILE = {
  ...EMPTY_PROFILE,
  name: "Sean",
  username: "seanseun",
  email: "www@example.com",
  age: "28",
  goals: ["build-muscle" as const],
  frequency: "3-4x" as const,
  experience: "intermediate" as const,
};

describe("SettingsScreen account card", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLogout.mockResolvedValue({ message: "Signed out" });
    mockDeleteAccount.mockResolvedValue({
      message: "Account permanently deleted",
    });
    mockResetCloudData.mockResolvedValue({ message: "Cloud data reset" });
    (
      confirmDestructive as jest.MockedFunction<typeof confirmDestructive>
    ).mockImplementation(({ onConfirm }) => {
      onConfirm();
    });
    useProfileStore.setState({
      profile: null,
      loaded: true,
      isSignedIn: false,
      signOut: useProfileStore.getState().signOut,
    });
  });

  it("shows sign up and log in when signed out", () => {
    renderSettings();

    fireEvent.press(screen.getByTestId("settings-sign-up"));
    expect(router.push).toHaveBeenCalledWith(AUTH_ROUTES.signup);

    fireEvent.press(screen.getByTestId("settings-log-in"));
    expect(router.push).toHaveBeenCalledWith(AUTH_ROUTES.login);
    expect(screen.queryByTestId("settings-log-out")).toBeNull();
    expect(screen.queryByTestId("settings-delete-account")).toBeNull();
  });

  it("shows the signed-in profile card and opens profile view", () => {
    useProfileStore.setState({
      isSignedIn: true,
      loaded: true,
      profile: {
        ...SIGNED_IN_PROFILE,
        goals: [...SIGNED_IN_PROFILE.goals],
      },
    });

    renderSettings();

    expect(screen.getByText("Sean")).toBeTruthy();
    expect(screen.getByText("@seanseun")).toBeTruthy();
    expect(screen.queryByText("www@example.com")).toBeNull();
    expect(screen.getByText("Your Profile →")).toBeTruthy();
    expect(screen.getByText("S")).toBeTruthy();
    expect(screen.queryByTestId("settings-sign-up")).toBeNull();
    expect(screen.queryByTestId("settings-log-in")).toBeNull();
    expect(screen.getByTestId("settings-log-out")).toBeTruthy();
    expect(screen.getByTestId("settings-delete-account")).toBeTruthy();

    fireEvent.press(screen.getByTestId("settings-account"));

    expect(router.push).toHaveBeenCalledWith(PROFILE_ROUTES.profile);
  });

  it("logs out from the account section", async () => {
    useProfileStore.setState({
      isSignedIn: true,
      loaded: true,
      profile: {
        ...SIGNED_IN_PROFILE,
        goals: [...SIGNED_IN_PROFILE.goals],
      },
    });

    renderSettings();
    fireEvent.press(screen.getByTestId("settings-log-out"));

    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalled();
      expect(useProfileStore.getState().isSignedIn).toBe(false);
    });
    expect(screen.getByTestId("settings-sign-up")).toBeTruthy();
  });

  it("deletes the account after typing DELETE", async () => {
    useProfileStore.setState({
      isSignedIn: true,
      loaded: true,
      profile: {
        ...SIGNED_IN_PROFILE,
        goals: [...SIGNED_IN_PROFILE.goals],
      },
    });

    renderSettings();
    fireEvent.press(screen.getByTestId("settings-delete-account"));
    expect(screen.getByTestId("delete-account-modal")).toBeTruthy();

    fireEvent.changeText(
      screen.getByTestId("delete-account-confirm-input"),
      "DELETE",
    );
    fireEvent.press(screen.getByTestId("delete-account-confirm"));

    await waitFor(() => {
      expect(mockDeleteAccount).toHaveBeenCalled();
      expect(useProfileStore.getState().isSignedIn).toBe(false);
      expect(useProfileStore.getState().profile).toBeNull();
    });
  });

  it("shows sync data and account actions near the bottom when signed in", () => {
    useProfileStore.setState({
      isSignedIn: true,
      loaded: true,
      profile: {
        ...SIGNED_IN_PROFILE,
        goals: [...SIGNED_IN_PROFILE.goals],
      },
    });

    renderSettings();

    expect(screen.getByTestId("settings-notifications")).toBeTruthy();
    fireEvent.press(screen.getByTestId("settings-notifications"));
    expect(router.push).toHaveBeenCalledWith("/notification-settings");
    expect(screen.getByTestId("settings-sync-data")).toBeTruthy();
    expect(screen.getByText("Syncing to your account")).toBeTruthy();
    fireEvent.press(screen.getByTestId("settings-records"));
    expect(router.push).toHaveBeenCalledWith("/prs");
    expect(screen.getByTestId("settings-reset-data")).toBeTruthy();
    expect(screen.getByTestId("settings-change-password")).toBeTruthy();
    expect(screen.getByTestId("settings-log-out")).toBeTruthy();
    expect(screen.getByTestId("settings-delete-account")).toBeTruthy();

    fireEvent.press(screen.getByTestId("settings-change-password"));
    expect(router.push).toHaveBeenCalledWith(AUTH_ROUTES.changePassword);
  });

  it("opens the in-app support screen", () => {
    renderSettings();
    fireEvent.press(screen.getByTestId("settings-support"));
    expect(router.push).toHaveBeenCalledWith("/support");
  });

  it("opens terms from the about section", () => {
    const spy = jest
      .spyOn(Linking, "openURL")
      .mockResolvedValue(undefined as never);
    renderSettings();
    fireEvent.press(screen.getByTestId("settings-terms"));
    expect(spy).toHaveBeenCalledWith(TERMS_URL);
    spy.mockRestore();
  });

  it("resets local data only when signed out", async () => {
    const resetAllData = jest.fn(async () => undefined);
    const resetAllTemplates = jest.fn(async () => undefined);
    const resetWeightLog = jest.fn(async () => undefined);
    useWorkoutStore.setState({ resetAllData });
    useSessionTemplateStore.setState({ resetAllTemplates });
    useWeightLogStore.setState({ resetWeightLog });

    renderSettings();
    fireEvent.press(screen.getByTestId("settings-reset-data-btn"));

    await waitFor(() => {
      expect(resetAllData).toHaveBeenCalled();
      expect(resetAllTemplates).toHaveBeenCalled();
      expect(resetWeightLog).toHaveBeenCalled();
    });
    expect(mockResetCloudData).not.toHaveBeenCalled();
    expect(confirmDestructive).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Reset all data?",
        message: expect.stringContaining("Theme preference is kept"),
      }),
    );
  });

  it("wipes cloud then local data when signed in", async () => {
    const resetAllData = jest.fn(async () => undefined);
    const resetAllTemplates = jest.fn(async () => undefined);
    const resetWeightLog = jest.fn(async () => undefined);
    useWorkoutStore.setState({ resetAllData });
    useSessionTemplateStore.setState({ resetAllTemplates });
    useWeightLogStore.setState({ resetWeightLog });
    useProfileStore.setState({
      isSignedIn: true,
      loaded: true,
      profile: {
        ...SIGNED_IN_PROFILE,
        goals: [...SIGNED_IN_PROFILE.goals],
      },
    });

    renderSettings();
    fireEvent.press(screen.getByTestId("settings-reset-data-btn"));

    await waitFor(() => {
      expect(mockResetCloudData).toHaveBeenCalled();
      expect(resetAllData).toHaveBeenCalled();
      expect(resetAllTemplates).toHaveBeenCalled();
      expect(resetWeightLog).toHaveBeenCalled();
    });
    expect(confirmDestructive).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining("cloud account"),
      }),
    );
  });

  it("keeps local data if cloud reset fails", async () => {
    const resetAllData = jest.fn(async () => undefined);
    const resetAllTemplates = jest.fn(async () => undefined);
    const resetWeightLog = jest.fn(async () => undefined);
    useWorkoutStore.setState({ resetAllData });
    useSessionTemplateStore.setState({ resetAllTemplates });
    useWeightLogStore.setState({ resetWeightLog });
    mockResetCloudData.mockRejectedValueOnce(new Error("Network error"));
    useProfileStore.setState({
      isSignedIn: true,
      loaded: true,
      profile: {
        ...SIGNED_IN_PROFILE,
        goals: [...SIGNED_IN_PROFILE.goals],
      },
    });

    renderSettings();
    fireEvent.press(screen.getByTestId("settings-reset-data-btn"));

    await waitFor(() => {
      expect(mockResetCloudData).toHaveBeenCalled();
    });
    expect(resetAllData).not.toHaveBeenCalled();
    expect(resetAllTemplates).not.toHaveBeenCalled();
    expect(resetWeightLog).not.toHaveBeenCalled();
  });
});
