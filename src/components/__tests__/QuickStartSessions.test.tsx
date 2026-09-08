import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import QuickStartSessions from "../QuickStartSessions";
import { ThemeProvider } from "../../context/ThemeContext";
import { useSessionTemplateStore } from "../../store/sessionTemplateStore";
import {
  HIIT_BIKE,
  TEST_SESSION_TEMPLATES,
} from "../../test-utils/sessionTemplateFixtures";

jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
  },
}));

function renderQuickStart() {
  return render(
    <ThemeProvider>
      <QuickStartSessions />
    </ThemeProvider>,
  );
}

describe("QuickStartSessions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useSessionTemplateStore.setState({
      catalogue: TEST_SESSION_TEMPLATES,
      overrides: {},
      cloudIds: {},
      loaded: true,
    });
  });

  it("renders a featured template from each category", () => {
    renderQuickStart();

    expect(screen.getByTestId("quick-start-sessions")).toBeTruthy();
    expect(screen.getByText("Core & Posture Activation")).toBeTruthy();
    expect(screen.getByText("20-min Steady State Treadmill")).toBeTruthy();
    expect(screen.getByText("Lower Body Cooldown")).toBeTruthy();
    expect(screen.getByText("8 min · 1 exercise")).toBeTruthy();
  });

  it("opens the template detail instead of a sessions tab", () => {
    renderQuickStart();
    fireEvent.press(screen.getByTestId("quick-start-pre-workout"));

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/session-template",
      params: { id: "core-activation" },
    });
  });

  it("prefers a saved template in that category", () => {
    useSessionTemplateStore.setState({
      overrides: {
        "my-hiit": { ...HIIT_BIKE, id: "my-hiit", source: "saved" },
      },
    });
    renderQuickStart();

    expect(screen.getByText("10-min HIIT Bike")).toBeTruthy();
    fireEvent.press(screen.getByTestId("quick-start-cardio"));
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/session-template",
      params: { id: "my-hiit" },
    });
  });

  it("hides when there are no templates", () => {
    useSessionTemplateStore.setState({
      catalogue: [],
      overrides: {},
      loaded: true,
    });
    renderQuickStart();

    expect(screen.queryByTestId("quick-start-sessions")).toBeNull();
  });
});
