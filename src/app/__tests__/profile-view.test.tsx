import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { act, render, screen, fireEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import ProfileViewScreen from "../profile/index";
import { PROFILE_ROUTES } from "../../constants/auth";
import { useProfileStore } from "../../store/profileStore";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { EMPTY_PROFILE } from "../../types/profile";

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

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const VIEW_PROFILE = {
  ...EMPTY_PROFILE,
  name: "Sean",
  email: "www@example.com",
  age: "28",
  gender: "male" as const,
  goals: ["tone-up" as const],
  frequency: "3-4x" as const,
  experience: "intermediate" as const,
  sessionLength: "45" as const,
  height: "175",
  weight: "70",
  bodyGoal: "Lose 5kg",
  bodyGoalDate: "Dec",
  trainLocation: "commercial" as const,
  favouriteExercises: ["Hip Thrust", "Bulgarian Split Squat"],
};

function renderView() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <ProfileViewScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("ProfileViewScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useProfileStore.setState({
      isSignedIn: true,
      loaded: true,
      profile: {
        ...VIEW_PROFILE,
        goals: [...VIEW_PROFILE.goals],
        favouriteExercises: [...VIEW_PROFILE.favouriteExercises],
      },
    });
  });

  it("renders read-only profile sections", () => {
    renderView();

    expect(screen.getByTestId("profile-view-screen")).toBeTruthy();
    expect(screen.getByText("YOUR PROFILE")).toBeTruthy();
    expect(screen.getByText("Sean")).toBeTruthy();
    expect(screen.getByText("28 · Male")).toBeTruthy();
    expect(screen.getByText("YOUR GOALS")).toBeTruthy();
    expect(screen.getByText("🎯 Tone Up")).toBeTruthy();
    expect(screen.getByText("Intermediate")).toBeTruthy();
    expect(screen.getByText("3-4 days / week")).toBeTruthy();
    expect(screen.getByText("45 min")).toBeTruthy();
    expect(screen.getByText("175 cm")).toBeTruthy();
    expect(screen.getByText("70 kg")).toBeTruthy();
    expect(screen.getByText("Lose 5kg by Dec")).toBeTruthy();
    expect(screen.getByText("🏋️ Commercial Gym")).toBeTruthy();
    expect(screen.getByText("Hip Thrust")).toBeTruthy();
    expect(screen.getByText("Bulgarian Split Squat")).toBeTruthy();
  });

  it("still shows section cards when profile fields are empty", () => {
    useProfileStore.setState({
      isSignedIn: true,
      loaded: true,
      profile: {
        ...EMPTY_PROFILE,
        name: "Sean",
        email: "www@example.com",
      },
    });

    renderView();

    expect(screen.getByTestId("profile-view-goals")).toBeTruthy();
    expect(screen.getByTestId("profile-view-body")).toBeTruthy();
    expect(screen.getByTestId("profile-view-training")).toBeTruthy();
    expect(screen.getByText("None yet — add some in Edit")).toBeTruthy();
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });

  it("opens edit from the header", () => {
    renderView();

    fireEvent.press(screen.getByTestId("profile-view-edit"));

    expect(router.push).toHaveBeenCalledWith(PROFILE_ROUTES.edit);
  });

  it("goes back when back is pressed", () => {
    renderView();

    fireEvent.press(screen.getByTestId("profile-view-back"));

    expect(router.replace).toHaveBeenCalledWith("/settings");
  });

  it("redirects signed-out users to settings", () => {
    useProfileStore.setState({
      isSignedIn: false,
      loaded: true,
      profile: null,
    });

    renderView();

    expect(router.replace).toHaveBeenCalledWith("/settings");
  });

  it("keeps hook order when the profile disappears after render", () => {
    const view = renderView();

    expect(screen.getByTestId("profile-view-screen")).toBeTruthy();

    act(() => {
      useProfileStore.setState({
        isSignedIn: false,
        loaded: true,
        profile: null,
      });
    });

    view.rerender(
      <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
        <ThemeProvider>
          <ProfileViewScreen />
        </ThemeProvider>
      </SafeAreaProvider>,
    );

    expect(screen.queryByTestId("profile-view-screen")).toBeNull();
    expect(router.replace).toHaveBeenCalledWith("/settings");
  });
});
