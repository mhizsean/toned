import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import SettingsScreen from "../settings";
import { AUTH_ROUTES, PROFILE_ROUTES } from "../../constants/auth";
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

describe("SettingsScreen account card", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useProfileStore.setState({
      profile: null,
      loaded: true,
      isSignedIn: false,
    });
  });

  it("shows sign up and log in when signed out", () => {
    renderSettings();

    fireEvent.press(screen.getByTestId("settings-sign-up"));
    expect(router.push).toHaveBeenCalledWith(AUTH_ROUTES.signup);

    fireEvent.press(screen.getByTestId("settings-log-in"));
    expect(router.push).toHaveBeenCalledWith(AUTH_ROUTES.login);
  });

  it("shows the signed-in profile card and opens profile", () => {
    useProfileStore.setState({
      isSignedIn: true,
      loaded: true,
      profile: {
        name: "Sean",
        email: "www@example.com",
        age: "28",
        goals: ["build-muscle"],
        frequency: "3-4x",
        experience: "intermediate",
        limitations: "",
        height: "",
        heightUnit: "cm",
        weight: "",
        weightUnit: "kg",
        bodyGoal: "",
        bodyGoalDate: "",
        trainLocation: null,
        favouriteExercises: [],
      },
    });

    renderSettings();

    expect(screen.getByText("Sean")).toBeTruthy();
    expect(screen.getByText("www@example.com")).toBeTruthy();
    expect(screen.getByText("Edit Profile →")).toBeTruthy();
    expect(screen.getByText("S")).toBeTruthy();
    expect(screen.queryByTestId("settings-sign-up")).toBeNull();
    expect(screen.queryByTestId("settings-log-in")).toBeNull();

    fireEvent.press(screen.getByTestId("settings-account"));

    expect(router.push).toHaveBeenCalledWith(PROFILE_ROUTES.profile);
  });
});
