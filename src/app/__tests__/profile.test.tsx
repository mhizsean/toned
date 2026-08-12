import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { Alert } from "react-native";
import {
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react-native";
import { router } from "expo-router";
import ProfileScreen from "../profile";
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
    replace: jest.fn(),
  },
}));

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const SIGNED_IN_PROFILE = {
  name: "Sean",
  email: "www@example.com",
  age: "28",
  goals: ["build-muscle" as const],
  frequency: "3-4x" as const,
  experience: "intermediate" as const,
  limitations: "",
  height: "175",
  heightUnit: "cm" as const,
  weight: "70",
  weightUnit: "kg" as const,
  bodyGoal: "",
  bodyGoalDate: "",
};

function renderProfile() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <ProfileScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("ProfileScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useProfileStore.setState({
      isSignedIn: true,
      loaded: true,
      profile: { ...SIGNED_IN_PROFILE, goals: [...SIGNED_IN_PROFILE.goals] },
      updateProfile: useProfileStore.getState().updateProfile,
    });
  });

  it("renders personal info and training profile fields", () => {
    renderProfile();

    expect(screen.getByTestId("profile-personal-info")).toBeTruthy();
    expect(screen.getByDisplayValue("Sean")).toBeTruthy();
    expect(screen.getByDisplayValue("www@example.com")).toBeTruthy();
    expect(screen.getByDisplayValue("28")).toBeTruthy();
    expect(
      screen.getByText("Changing email requires verification"),
    ).toBeTruthy();
    expect(screen.getByText("TRAINING PROFILE")).toBeTruthy();
    expect(screen.getByText("PRIMARY GOAL")).toBeTruthy();
    expect(screen.getByText("Build Muscle")).toBeTruthy();
    expect(screen.getByText("EXPERIENCE LEVEL (Recommended)")).toBeTruthy();
    expect(screen.getByText("WORKOUT FREQUENCY")).toBeTruthy();
    expect(screen.getByTestId("profile-body-metrics")).toBeTruthy();
    expect(screen.getByDisplayValue("175")).toBeTruthy();
    expect(screen.getByDisplayValue("70")).toBeTruthy();
    expect(screen.getByTestId("profile-body-goal")).toBeTruthy();
    expect(
      screen.getByTestId("profile-experience-intermediate").props
        .accessibilityState,
    ).toEqual(expect.objectContaining({ selected: true }));
    expect(
      screen.getByTestId("profile-frequency-3-4x").props.accessibilityState,
    ).toEqual(expect.objectContaining({ selected: true }));
  });

  it("enables save after edits and persists changes", async () => {
    renderProfile();

    expect(screen.getByTestId("profile-save-footer").props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );

    fireEvent.changeText(screen.getByTestId("profile-name-input"), "Sam");
    fireEvent.press(screen.getByTestId("profile-goal-tone-up"));
    fireEvent.press(screen.getByTestId("profile-experience-advanced"));
    fireEvent.press(screen.getByTestId("profile-frequency-daily"));
    fireEvent.changeText(screen.getByTestId("profile-height-input"), "180");
    fireEvent.press(screen.getByTestId("profile-weight-unit-lbs"));
    fireEvent.changeText(
      screen.getByTestId("profile-body-goal-input"),
      "Lose 5kg by December 2026",
    );

    const save = screen.getByTestId("profile-save-footer");
    expect(save.props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: false }),
    );

    fireEvent.press(save);

    await waitFor(() => {
      expect(router.back).toHaveBeenCalled();
    });
    expect(useProfileStore.getState().profile).toEqual(
      expect.objectContaining({
        name: "Sam",
        goals: expect.arrayContaining(["build-muscle", "tone-up"]),
        experience: "advanced",
        frequency: "daily",
        height: "180",
        weightUnit: "lbs",
        bodyGoal: "Lose 5kg by December 2026",
      }),
    );
  });

  it("goes back when back is pressed", () => {
    renderProfile();

    fireEvent.press(screen.getByTestId("profile-back"));

    expect(router.back).toHaveBeenCalled();
  });

  it("shows a coming soon alert for change photo", () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    renderProfile();

    fireEvent.press(screen.getByTestId("profile-change-photo"));

    expect(alert).toHaveBeenCalledWith(
      "Change photo",
      "Photo upload is coming soon.",
    );
    alert.mockRestore();
  });

  it("redirects signed-out users to settings", () => {
    useProfileStore.setState({
      isSignedIn: false,
      loaded: true,
      profile: null,
    });

    renderProfile();

    expect(router.replace).toHaveBeenCalledWith("/settings");
  });
});
