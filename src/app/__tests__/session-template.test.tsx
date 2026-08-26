import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  jest,
} from "@jest/globals";
import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react-native";
import { Alert } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import SessionTemplateScreen from "../session-template";
import { useWorkoutStore } from "../../store/workoutStore";
import { useProfileStore } from "../../store/profileStore";
import { libraryItemsFromNames } from "../../types/library";
import { useSessionTemplateStore } from "../../store/sessionTemplateStore";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { getSessionTemplateById } from "../../data/sessionTemplates";

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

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
  },
  useLocalSearchParams: jest.fn(),
}));

const mockUseLocalSearchParams = useLocalSearchParams as jest.MockedFunction<
  typeof useLocalSearchParams
>;

async function flushPromises() {
  await act(async () => {
    await Promise.resolve();
  });
}

function renderDetail() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <SessionTemplateScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("SessionTemplateScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseLocalSearchParams.mockReturnValue({
      id: "glutes-legs-full-warmup",
    });
    useWorkoutStore.setState({
      sessions: [],
      activeSession: null,
      finishedForTodayDate: null,
      scheduleLoaded: false,
      libraryExercises: libraryItemsFromNames(["Push-Up"]),
      weeklySchedule: {},
    });
    useSessionTemplateStore.setState({
      overrides: {},
      removedIds: [],
      loaded: true,
    });
    useProfileStore.setState({ isSignedIn: false, profile: null });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("renders template details and exercises", () => {
    renderDetail();

    expect(
      screen.getByText("GLUTES & LEGS – FULL WARMUP"),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Wakes up the glutes and hamstrings before heavy compound lifts.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("10 min")).toBeTruthy();
    expect(screen.getByText("5 exercises")).toBeTruthy();
    expect(screen.getByText("Glutes & Legs")).toBeTruthy();
    expect(screen.getByText("SYSTEM TEMPLATE")).toBeTruthy();
    expect(screen.getByText("Hip Thrust (Smith Machine)")).toBeTruthy();
    expect(screen.getAllByText("3 × 10").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Romanian Deadlift")).toBeTruthy();
    expect(screen.getAllByText("3 × 12").length).toBeGreaterThanOrEqual(1);
  });

  it("opens the start confirmation modal", () => {
    renderDetail();
    fireEvent.press(screen.getByTestId("session-template-start"));

    expect(screen.getByTestId("start-session-modal")).toBeTruthy();
    expect(screen.getByText("Start this session?")).toBeTruthy();
    expect(
      screen.getByText(
        "Glutes & Legs – Full Warmup · 5 exercises · ~10 min",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Start Session")).toBeTruthy();
    expect(screen.getByText("15")).toBeTruthy();
    expect(screen.getByText("~10m")).toBeTruthy();
  });

  it("cancels start without beginning a workout", () => {
    renderDetail();
    fireEvent.press(screen.getByTestId("session-template-start"));
    fireEvent.press(screen.getByTestId("start-session-cancel"));

    expect(screen.queryByText("Start this session?")).toBeNull();
    expect(useWorkoutStore.getState().activeSession).toBeNull();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("starts a workout from the template after confirming", async () => {
    renderDetail();
    fireEvent.press(screen.getByTestId("session-template-start"));
    fireEvent.press(screen.getByTestId("start-session-confirm"));
    await flushPromises();

    expect(
      useWorkoutStore.getState().activeSession?.exercises.map((e) => e.name),
    ).toEqual([
      "Hip Thrust (Smith Machine)",
      "Romanian Deadlift",
      "Cable Kickback",
      "Bulgarian Split Squat",
      "Walking Lunge",
    ]);
    expect(router.replace).toHaveBeenCalledWith("/session");
  });

  it("opens the edit screen", () => {
    useProfileStore.setState({ isSignedIn: true });
    renderDetail();
    fireEvent.press(screen.getByTestId("session-template-edit"));

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/edit-session-template",
      params: { id: "glutes-legs-full-warmup" },
    });
  });

  it("prompts to sign in before editing when logged out", () => {
    const alertSpy = jest.spyOn(Alert, "alert");
    renderDetail();
    fireEvent.press(screen.getByTestId("session-template-edit"));

    expect(alertSpy).toHaveBeenCalledWith(
      "Sign in to edit",
      "Sign in to edit and save this template.",
      expect.any(Array),
    );
    expect(router.push).not.toHaveBeenCalled();

    const buttons = alertSpy.mock.calls[0][2] as Array<{
      text: string;
      onPress?: () => void;
    }>;
    buttons.find((button) => button.text === "Sign in")?.onPress?.();
    expect(router.push).toHaveBeenCalledWith("/auth/login");
    alertSpy.mockRestore();
  });

  it("shows saved template overrides on the detail screen", () => {
    const base = getSessionTemplateById("glutes-legs-full-warmup")!;
    useSessionTemplateStore.setState({
      overrides: {
        "glutes-legs-full-warmup": {
          ...base,
          source: "saved",
          title: "My Leg Day Warmup",
          exercises: [{ name: "Romanian Deadlift", sets: 3, reps: 12 }],
        },
      },
    });

    renderDetail();

    expect(screen.getByText("MY LEG DAY WARMUP")).toBeTruthy();
    expect(screen.getByText("YOUR SAVED")).toBeTruthy();
    expect(screen.getByText("Romanian Deadlift")).toBeTruthy();
    expect(screen.queryByText("Hip Thrust (Smith Machine)")).toBeNull();
  });

  it("disables remove on system templates", () => {
    renderDetail();

    const remove = screen.getByTestId("session-template-remove");
    expect(remove.props.accessibilityState?.disabled).toBe(true);

    fireEvent.press(remove);
    expect(screen.queryByText("Remove this template?")).toBeNull();
  });

  it("bookmarks a system template into saved", async () => {
    useProfileStore.setState({ isSignedIn: true });
    renderDetail();

    fireEvent.press(screen.getByTestId("session-template-bookmark"));
    await flushPromises();

    const saved = useSessionTemplateStore
      .getState()
      .getTemplate("glutes-legs-full-warmup");
    expect(saved?.source).toBe("saved");
    expect(screen.getByText("YOUR SAVED")).toBeTruthy();
  });

  it("prompts to sign in before saving a template when logged out", () => {
    const alertSpy = jest.spyOn(Alert, "alert");
    renderDetail();
    fireEvent.press(screen.getByTestId("session-template-bookmark"));

    expect(alertSpy).toHaveBeenCalledWith(
      "Sign in to save",
      "Sign in to save this template.",
      expect.any(Array),
    );
    expect(
      useSessionTemplateStore.getState().getTemplate("glutes-legs-full-warmup")
        ?.source,
    ).not.toBe("saved");

    const buttons = alertSpy.mock.calls[0][2] as Array<{
      text: string;
      onPress?: () => void;
    }>;
    buttons.find((button) => button.text === "Sign in")?.onPress?.();
    expect(router.push).toHaveBeenCalledWith("/auth/login");
    alertSpy.mockRestore();
  });

  it("opens the remove confirmation modal for saved templates", () => {
    const base = getSessionTemplateById("leg-day-prep")!;
    mockUseLocalSearchParams.mockReturnValue({ id: "leg-day-prep" });
    useSessionTemplateStore.setState({
      overrides: {
        "leg-day-prep": { ...base, source: "saved" },
      },
    });
    renderDetail();

    fireEvent.press(screen.getByTestId("session-template-remove"));

    expect(screen.getByTestId("remove-template-modal")).toBeTruthy();
    expect(screen.getByText("Remove this template?")).toBeTruthy();
    expect(
      screen.getByText(
        "“Leg Day Prep” will be permanently removed from your saved templates.",
      ),
    ).toBeTruthy();
  });

  it("cancels remove without deleting the template", () => {
    const base = getSessionTemplateById("leg-day-prep")!;
    mockUseLocalSearchParams.mockReturnValue({ id: "leg-day-prep" });
    useSessionTemplateStore.setState({
      overrides: {
        "leg-day-prep": { ...base, source: "saved" },
      },
    });
    renderDetail();

    fireEvent.press(screen.getByTestId("session-template-remove"));
    fireEvent.press(screen.getByTestId("remove-template-cancel"));

    expect(screen.queryByText("Remove this template?")).toBeNull();
    expect(useSessionTemplateStore.getState().removedIds).toEqual([]);
    expect(router.back).not.toHaveBeenCalled();
  });

  it("removes a saved template and navigates back on confirm", async () => {
    const base = getSessionTemplateById("leg-day-prep")!;
    const customId = "user-leg-day";
    mockUseLocalSearchParams.mockReturnValue({ id: customId });
    useSessionTemplateStore.setState({
      overrides: {
        [customId]: { ...base, id: customId, source: "saved" },
      },
    });
    renderDetail();

    fireEvent.press(screen.getByTestId("session-template-remove"));
    fireEvent.press(screen.getByTestId("remove-template-confirm"));
    await flushPromises();

    expect(useSessionTemplateStore.getState().removedIds).toContain(
      customId,
    );
    expect(
      useSessionTemplateStore.getState().getTemplate(customId),
    ).toBeUndefined();
    expect(router.back).toHaveBeenCalled();
  });

  it("unsaves an edited system template back to the original", async () => {
    const base = getSessionTemplateById("glutes-legs-full-warmup")!;
    useSessionTemplateStore.setState({
      overrides: {
        "glutes-legs-full-warmup": {
          ...base,
          source: "saved",
          title: "My Warmup",
        },
      },
    });

    renderDetail();
    fireEvent.press(screen.getByTestId("session-template-remove"));
    fireEvent.press(screen.getByTestId("remove-template-confirm"));
    await flushPromises();

    const restored = useSessionTemplateStore
      .getState()
      .getTemplate("glutes-legs-full-warmup");
    expect(restored?.source).toBe("system");
    expect(restored?.title).toBe(base.title);
    expect(screen.getByText("SYSTEM TEMPLATE")).toBeTruthy();
    expect(router.back).not.toHaveBeenCalled();
  });

  it("shows missing state for unknown ids", () => {
    mockUseLocalSearchParams.mockReturnValue({ id: "missing" });
    renderDetail();

    expect(screen.getByText("SESSION NOT FOUND")).toBeTruthy();
  });
});
