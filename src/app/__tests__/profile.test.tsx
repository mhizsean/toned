import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react-native";
import { router } from "expo-router";
import ProfileScreen from "../profile/edit";
import { useProfileStore } from "../../store/profileStore";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { EMPTY_PROFILE } from "../../types/profile";
import { checkUsernameAvailable } from "../../api/auth";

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
    canGoBack: jest.fn(() => true),
  },
}));

jest.mock("../../api/auth", () => ({
  checkUsernameAvailable: jest.fn(async () => ({
    available: true,
    reason: null,
  })),
}));

jest.mock("../../api/profile", () => ({
  getProfile: jest.fn(async () => ({
    name: "",
    age: "",
    gender: null,
    goals: [],
    frequency: null,
    experience: null,
    session_length: null,
    limitations: "",
    height: "",
    height_unit: "cm",
    weight: "",
    weight_unit: "kg",
    body_goal: "",
    body_goal_date: "",
    train_location: null,
    favourite_exercises: [],
    avatar_id: null,
    updated_at: null,
  })),
  updateProfile: jest.fn(async () => ({})),
  listAvatars: jest.fn(async () => ({
    avatars: [
      { id: "toned-avatar-01", url: "/profile/avatars/toned-avatar-01" },
    ],
  })),
}));

jest.mock("../../components/TemplateExercisePicker", () => {
  const React = require("react");
  const { Text, TouchableOpacity } = require("react-native");
  return function MockTemplateExercisePicker({
    visible,
    onAddSelected,
    onClose,
  }: {
    visible: boolean;
    onAddSelected: (names: string[]) => void;
    onClose: () => void;
  }) {
    if (!visible) return null;
    return React.createElement(
      React.Fragment,
      null,
      React.createElement(
        TouchableOpacity,
        {
          testID: "mock-add-favourite",
          onPress: () => onAddSelected(["Hip Thrust"]),
        },
        React.createElement(Text, null, "Add Hip Thrust"),
      ),
      React.createElement(
        TouchableOpacity,
        { testID: "mock-close-picker", onPress: onClose },
        React.createElement(Text, null, "Close"),
      ),
    );
  };
});

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const SIGNED_IN_PROFILE = {
  ...EMPTY_PROFILE,
  name: "Sean",
  email: "www@example.com",
  age: "28",
  gender: "male" as const,
  goals: ["build-muscle" as const],
  frequency: "3-4x" as const,
  experience: "intermediate" as const,
  sessionLength: "45" as const,
  height: "175",
  weight: "70",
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
    jest.mocked(checkUsernameAvailable).mockResolvedValue({
      available: true,
      reason: null,
    });
    useProfileStore.setState({
      isSignedIn: true,
      loaded: true,
      avatars: [],
      profile: {
        ...SIGNED_IN_PROFILE,
        goals: [...SIGNED_IN_PROFILE.goals],
        favouriteExercises: [...SIGNED_IN_PROFILE.favouriteExercises],
      },
      updateProfile: useProfileStore.getState().updateProfile,
    });
  });

  it("renders personal info and training profile fields", () => {
    renderProfile();

    expect(screen.getByTestId("profile-personal-info")).toBeTruthy();
    expect(screen.getByDisplayValue("Sean")).toBeTruthy();
    expect(screen.getByDisplayValue("www@example.com")).toBeTruthy();
    expect(screen.getByDisplayValue("28")).toBeTruthy();
    expect(screen.getByText("Email can’t be changed here")).toBeTruthy();
    expect(screen.getByTestId("profile-email-input").props.editable).toBe(
      false,
    );
    expect(screen.getByText("TRAINING PROFILE")).toBeTruthy();
    expect(screen.getByText("PRIMARY GOAL")).toBeTruthy();
    expect(screen.getByText("Build Muscle")).toBeTruthy();
    expect(screen.getByText("EXPERIENCE LEVEL (Recommended)")).toBeTruthy();
    expect(screen.getByText("WORKOUT FREQUENCY")).toBeTruthy();
    expect(screen.getByTestId("profile-body-metrics")).toBeTruthy();
    expect(screen.getByDisplayValue("175")).toBeTruthy();
    expect(screen.getByDisplayValue("70")).toBeTruthy();
    expect(screen.getByTestId("profile-body-goal")).toBeTruthy();
    expect(screen.getByTestId("profile-prefs-health")).toBeTruthy();
    expect(screen.getByText("WHERE DO YOU TRAIN?")).toBeTruthy();
    expect(screen.getByText("FAVOURITE EXERCISES (Optional)")).toBeTruthy();
    expect(screen.getByText("HEALTH & LIMITATIONS (Optional)")).toBeTruthy();
    expect(screen.getByTestId("profile-limitations-counter")).toHaveTextContent(
      "0/300",
    );
    expect(
      screen.getByTestId("profile-experience-intermediate").props
        .accessibilityState,
    ).toEqual(expect.objectContaining({ selected: true }));
    expect(
      screen.getByTestId("profile-frequency-3-4x").props.accessibilityState,
    ).toEqual(expect.objectContaining({ selected: true }));
  });

  it("saves training preferences and limitations", async () => {
    renderProfile();

    fireEvent.press(screen.getByTestId("profile-train-commercial"));
    fireEvent.press(screen.getByTestId("profile-add-favourite"));
    fireEvent.press(screen.getByTestId("mock-add-favourite"));
    fireEvent.changeText(
      screen.getByTestId("profile-limitations-input"),
      "Lower back pain",
    );

    expect(screen.getByText("Hip Thrust")).toBeTruthy();
    expect(screen.getByTestId("profile-limitations-counter")).toHaveTextContent(
      "15/300",
    );

    fireEvent.press(screen.getByTestId("profile-save-footer"));

    await waitFor(() => {
      expect(router.back).toHaveBeenCalled();
    });
    expect(useProfileStore.getState().profile).toEqual(
      expect.objectContaining({
        trainLocation: "commercial",
        favouriteExercises: ["Hip Thrust"],
        limitations: "Lower back pain",
      }),
    );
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

  it("returns to the profile view when back is pressed", () => {
    renderProfile();

    fireEvent.press(screen.getByTestId("profile-back"));

    expect(router.back).toHaveBeenCalled();
  });

  it("returns to the profile view when cancel is pressed", () => {
    renderProfile();

    fireEvent.press(screen.getByTestId("profile-cancel"));

    expect(router.back).toHaveBeenCalled();
  });

  it("opens the avatar picker and saves the selected portrait", async () => {
    useProfileStore.setState({
      avatars: [
        { id: "toned-avatar-01", url: "/profile/avatars/toned-avatar-01" },
      ],
    });
    renderProfile();

    fireEvent.press(screen.getByTestId("profile-change-photo"));

    expect(screen.getByTestId("avatar-picker-sheet")).toBeTruthy();
    fireEvent.press(screen.getByTestId("avatar-picker-toned-avatar-01"));
    fireEvent.press(screen.getByTestId("profile-save-footer"));

    await waitFor(() => {
      expect(router.back).toHaveBeenCalled();
    });
    expect(useProfileStore.getState().profile?.avatarId).toBe("toned-avatar-01");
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

  it("blocks save when the new username is taken", async () => {
    jest.mocked(checkUsernameAvailable).mockResolvedValue({
      available: false,
      reason: "That username is taken",
    });
    renderProfile();

    fireEvent.changeText(screen.getByTestId("profile-username-input"), "lifted");

    await waitFor(() => {
      expect(screen.getByText("That username is taken")).toBeTruthy();
    });
    expect(screen.getByTestId("profile-save-footer").props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  });
});
