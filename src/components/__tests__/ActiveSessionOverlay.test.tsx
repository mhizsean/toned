import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react-native";
import ActiveSessionOverlay from "../ActiveSessionOverlay";
import { useWorkoutStore } from "../../store/workoutStore";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

jest.mock("../ActiveSessionView", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return function MockActiveSessionView() {
    return React.createElement(Text, null, "session-body");
  };
});

function renderOverlay() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <ActiveSessionOverlay />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

function setLiveSession(open: boolean, timerStatus: "running" | "paused" = "running") {
  useWorkoutStore.setState({
    activeSession: {
      id: "live-1",
      date: "2026-06-17T10:00:00.000Z",
      exercises: [{ name: "Push-Up", sets: [] }],
      startedAt: "2026-06-17T10:00:00.000Z",
      elapsedMs: 0,
      timerStatus,
    },
    sessionSheetOpen: open,
  });
}

describe("ActiveSessionOverlay", () => {
  beforeEach(() => {
    useWorkoutStore.setState({
      sessions: [],
      activeSession: null,
      sessionSheetOpen: false,
    });
  });

  it("renders nothing when there is no active session", () => {
    renderOverlay();
    expect(screen.queryByTestId("active-session-sheet")).toBeNull();
    expect(screen.queryByTestId("live-session-chip")).toBeNull();
  });

  it("shows the session sheet when the overlay is open", () => {
    setLiveSession(true);
    renderOverlay();

    expect(screen.getByTestId("active-session-sheet")).toBeTruthy();
    expect(screen.getByTestId("session-sheet-handle")).toBeTruthy();
    expect(screen.getByText("session-body")).toBeTruthy();
    expect(screen.queryByTestId("live-session-chip")).toBeNull();
  });

  it("shows a live chip when the sheet is minimized and reopens on press", () => {
    setLiveSession(false);
    renderOverlay();

    expect(screen.queryByTestId("active-session-sheet")).toBeNull();
    expect(screen.getByTestId("live-session-chip")).toBeTruthy();
    expect(screen.getByText("LIVE")).toBeTruthy();

    fireEvent.press(screen.getByTestId("live-session-chip"));

    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(true);
    expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe(
      "running",
    );
  });

  it("does not pause the timer when the sheet is minimized", () => {
    setLiveSession(true, "running");
    renderOverlay();

    act(() => {
      useWorkoutStore.getState().minimizeSessionSheet();
    });

    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(false);
    expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe(
      "running",
    );
    expect(screen.getByTestId("live-session-chip")).toBeTruthy();
  });

  it("shows a paused chip when the minimized session is paused", () => {
    setLiveSession(false, "paused");
    renderOverlay();

    expect(screen.getByTestId("live-session-chip")).toBeTruthy();
    expect(screen.getByText("PAUSED")).toBeTruthy();
    expect(screen.queryByText("LIVE")).toBeNull();

    fireEvent.press(screen.getByTestId("live-session-chip"));

    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(true);
    expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe(
      "paused",
    );
  });
});
