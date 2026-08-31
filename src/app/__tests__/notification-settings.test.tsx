import { describe, it, expect, jest } from "@jest/globals";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import NotificationSettingsScreen from "../notification-settings";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { goBack } from "../../utils/navigation";

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: ({ name }: { name: string }) =>
      React.createElement(Text, null, name),
  };
});

jest.mock("../../utils/navigation", () => ({
  goBack: jest.fn(),
}));

jest.mock("../../notifications/service", () => ({
  ensureNotificationPermission: jest.fn(async () => true),
}));

jest.mock("../../notifications/preferences", () => ({
  getNotificationPrefs: jest.fn(async () => ({
    endOfDay: true,
    sessionInactivity: true,
    restComplete: true,
    morningPlan: true,
    streakAtRisk: true,
    weeklyPlan: true,
    buddyCompleted: true,
    buddyStarted: false,
    buddyNudge: true,
    buddyReacted: false,
  })),
  setNotificationPref: jest.fn(),
  applyCloudBuddyPrefs: jest.fn(),
  getNotificationsMaster: jest.fn(async () => true),
  setNotificationsMaster: jest.fn(),
}));

jest.mock("../../notifications/sync", () => ({
  cancelAllTonedNotifications: jest.fn(),
}));

jest.mock("../../notifications/pushToken", () => ({
  clearBuddyPushToken: jest.fn(),
  syncBuddyPushToken: jest.fn(),
}));

jest.mock("../../api/preferences", () => ({
  getPreferences: jest.fn(async () => {
    throw new Error("offline");
  }),
}));

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderScreen() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <NotificationSettingsScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("NotificationSettingsScreen", () => {
  it("lists each reminder toggle", () => {
    renderScreen();

    expect(screen.getByText("NOTIFICATIONS")).toBeTruthy();
    expect(screen.getByTestId("settings-notify-all")).toBeTruthy();
    expect(screen.getByText("All notifications")).toBeTruthy();
    expect(screen.getByTestId("settings-notify-end-of-day")).toBeTruthy();
    expect(screen.getByTestId("settings-notify-idle-session")).toBeTruthy();
    expect(screen.getByTestId("settings-notify-rest")).toBeTruthy();
    expect(screen.getByTestId("settings-notify-morning")).toBeTruthy();
    expect(screen.getByTestId("settings-notify-streak")).toBeTruthy();
    expect(screen.getByTestId("settings-notify-weekly")).toBeTruthy();
    expect(screen.getByTestId("settings-notify-buddy-completed")).toBeTruthy();
    expect(screen.getByTestId("settings-notify-buddy-started")).toBeTruthy();
    expect(screen.getByTestId("settings-notify-buddy-nudge")).toBeTruthy();
    expect(screen.getByTestId("settings-notify-buddy-reacted")).toBeTruthy();
  });

  it("goes back to settings", () => {
    renderScreen();
    fireEvent.press(screen.getByLabelText("Go back"));
    expect(goBack).toHaveBeenCalledWith("/settings");
  });
});
