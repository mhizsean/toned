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
import { TEST_SESSION_TEMPLATES, getTestTemplate } from "../../test-utils/sessionTemplateFixtures";
import { addTemplateToPlan } from "../../api/templates";

jest.mock("../../api/templates", () => {
  const actual = jest.requireActual("../../api/templates") as object;
  return {
    ...actual,
    addTemplateToPlan: jest.fn(),
  };
});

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
    canGoBack: jest.fn(() => true),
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
      id: "glutes-legs-warmup",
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
      catalogue: TEST_SESSION_TEMPLATES,
      overrides: {},
      cloudIds: {},
      loaded: true,
    });
    useProfileStore.setState({ isSignedIn: false, profile: null });
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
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
        "Activate the glutes, open the hips and prepare your legs for heavy lower-body training.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("10 min")).toBeTruthy();
    expect(screen.getByText("5 exercises")).toBeTruthy();
    expect(screen.getByText("Glutes & Legs")).toBeTruthy();
    expect(screen.queryByText("SYSTEM TEMPLATE")).toBeNull();
    expect(screen.queryByText("YOUR SAVED")).toBeNull();
    expect(screen.getByText("Glute Bridge")).toBeTruthy();
    expect(screen.getAllByText("2 × 12").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Bodyweight Squat")).toBeTruthy();
    expect(screen.getAllByText("2 × 10").length).toBeGreaterThanOrEqual(1);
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
    expect(screen.getByText("SETS")).toBeTruthy();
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
      "Glute Bridge (Bodyweight)",
      "Banded Lateral Walk",
      "Bodyweight Squat",
      "Leg Swings",
      "Hip Flexor Stretch",
    ]);
    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(true);
  });

  it("warns that an in-progress session will be lost before starting a template", async () => {
    useWorkoutStore.setState({
      activeSession: {
        id: "current",
        date: "2026-06-17T10:00:00.000Z",
        exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 8 }] }],
        startedAt: "2026-06-17T10:00:00.000Z",
        elapsedMs: 0,
        timerStatus: "running",
      },
      sessionSheetOpen: false,
    });

    renderDetail();
    fireEvent.press(screen.getByTestId("session-template-start"));
    fireEvent.press(screen.getByTestId("start-session-confirm"));
    await flushPromises();

    expect(Alert.alert).toHaveBeenCalledWith(
      "Replace current session?",
      expect.stringContaining("discards the current session"),
      expect.any(Array),
    );
    expect(useWorkoutStore.getState().activeSession?.id).toBe("current");

    const startNew = (
      (Alert.alert as jest.Mock).mock.calls[
        (Alert.alert as jest.Mock).mock.calls.length - 1
      ][2] as Array<{ text: string; onPress?: () => void }>
    ).find((b) => b.text === "Start new");
    await act(async () => {
      startNew?.onPress?.();
    });
    await flushPromises();

    expect(useWorkoutStore.getState().activeSession?.id).not.toBe("current");
    expect(
      useWorkoutStore.getState().activeSession?.exercises.map((e) => e.name),
    ).toEqual([
      "Glute Bridge (Bodyweight)",
      "Banded Lateral Walk",
      "Bodyweight Squat",
      "Leg Swings",
      "Hip Flexor Stretch",
    ]);
  });

  it("opens the edit screen", () => {
    useProfileStore.setState({ isSignedIn: true });
    renderDetail();
    fireEvent.press(screen.getByTestId("session-template-edit"));

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/edit-session-template",
      params: { id: "glutes-legs-warmup", fromTab: undefined },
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
    const base = getTestTemplate("glutes-legs-warmup")!;
    useSessionTemplateStore.setState({
      overrides: {
        "glutes-legs-warmup": {
          ...base,
          source: "saved",
          title: "My Leg Day Warmup",
          exercises: [{ name: "Romanian Deadlift", sets: 3, reps: 12 }],
        },
      },
    });

    renderDetail();

    expect(screen.getByText("MY LEG DAY WARMUP")).toBeTruthy();
    expect(screen.queryByText("YOUR SAVED")).toBeNull();
    expect(screen.queryByText("SYSTEM TEMPLATE")).toBeNull();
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
      .getTemplate("glutes-legs-warmup");
    expect(saved?.source).toBe("saved");
    expect(screen.queryByText("YOUR SAVED")).toBeNull();
    expect(screen.getByTestId("session-template-bookmark")).toBeTruthy();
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
      useSessionTemplateStore.getState().getTemplate("glutes-legs-warmup")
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
    const base = getTestTemplate("hiit-bike")!;
    mockUseLocalSearchParams.mockReturnValue({ id: "hiit-bike" });
    useSessionTemplateStore.setState({
      overrides: {
        "hiit-bike": { ...base, source: "saved" },
      },
    });
    renderDetail();

    fireEvent.press(screen.getByTestId("session-template-remove"));

    expect(screen.getByTestId("remove-template-modal")).toBeTruthy();
    expect(screen.getByText("Remove this template?")).toBeTruthy();
    expect(
      screen.getByText(
        "“10-min HIIT Bike” will be permanently removed from your saved templates.",
      ),
    ).toBeTruthy();
  });

  it("cancels remove without deleting the template", () => {
    const base = getTestTemplate("hiit-bike")!;
    mockUseLocalSearchParams.mockReturnValue({ id: "hiit-bike" });
    useSessionTemplateStore.setState({
      overrides: {
        "hiit-bike": { ...base, source: "saved" },
      },
    });
    renderDetail();

    fireEvent.press(screen.getByTestId("session-template-remove"));
    fireEvent.press(screen.getByTestId("remove-template-cancel"));

    expect(screen.queryByText("Remove this template?")).toBeNull();
    expect(
      useSessionTemplateStore.getState().overrides["hiit-bike"]?.source,
    ).toBe("saved");
    expect(router.back).not.toHaveBeenCalled();
  });

  it("removes a saved template and navigates back on confirm", async () => {
    const base = getTestTemplate("hiit-bike")!;
    const customId = "user-hiit-bike";
    mockUseLocalSearchParams.mockReturnValue({ id: customId });
    useProfileStore.setState({ isSignedIn: true, profile: null });
    useSessionTemplateStore.setState({
      overrides: {
        [customId]: { ...base, id: customId, source: "saved" },
      },
    });
    renderDetail();

    fireEvent.press(screen.getByTestId("session-template-remove"));
    fireEvent.press(screen.getByTestId("remove-template-confirm"));
    await flushPromises();

    expect(
      useSessionTemplateStore.getState().getTemplate(customId),
    ).toBeUndefined();
    expect(router.replace).toHaveBeenCalledWith("/");
    expect(router.back).not.toHaveBeenCalled();
  });

  it("unsaves an edited system template back to the original", async () => {
    const base = getTestTemplate("glutes-legs-warmup")!;
    useProfileStore.setState({ isSignedIn: true, profile: null });
    useSessionTemplateStore.setState({
      overrides: {
        "glutes-legs-warmup": {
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
      .getTemplate("glutes-legs-warmup");
    expect(restored?.source).toBe("system");
    expect(restored?.title).toBe(base.title);
    expect(screen.queryByText("SYSTEM TEMPLATE")).toBeNull();
    expect(router.back).not.toHaveBeenCalled();
  });

  it("shows missing state for unknown ids", () => {
    mockUseLocalSearchParams.mockReturnValue({ id: "missing" });
    renderDetail();

    expect(screen.getByText("SESSION NOT FOUND")).toBeTruthy();
  });

  it("leaves the template instead of returning to the editor", () => {
    renderDetail();
    fireEvent.press(screen.getByTestId("session-template-back"));

    expect(router.replace).toHaveBeenCalledWith("/");
    expect(router.back).not.toHaveBeenCalled();
  });

  it("returns to the sessions filter the template was opened from", () => {
    mockUseLocalSearchParams.mockReturnValue({
      id: "glutes-legs-warmup",
      fromTab: "pre-workout",
    });
    renderDetail();
    fireEvent.press(screen.getByTestId("session-template-back"));

    expect(router.replace).toHaveBeenCalledWith({
      pathname: "/sessions",
      params: { tab: "pre-workout" },
    });
    expect(router.back).not.toHaveBeenCalled();
  });

  it("opens add-to-plan and copies the template onto a weekday", async () => {
    renderDetail();
    expect(screen.getByText("Add to plan")).toBeTruthy();
    fireEvent.press(screen.getByTestId("session-template-add-to-plan"));

    expect(screen.getByTestId("add-template-to-plan-modal")).toBeTruthy();
    fireEvent.press(screen.getByTestId("add-to-plan-day-Mon"));
    fireEvent.press(screen.getByTestId("add-to-plan-confirm"));
    await flushPromises();

    expect(addTemplateToPlan).not.toHaveBeenCalled();
    expect(
      useWorkoutStore.getState().weeklySchedule.Mon?.exercises.map((ex) => ex.name),
    ).toContain("Glute Bridge (Bodyweight)");
    expect(Alert.alert).toHaveBeenCalledWith(
      "Added to plan",
      "Added to Mon (replace)",
      expect.any(Array),
    );
  });

  it("sends add-to-plan to the server when signed in", async () => {
    useProfileStore.setState({ isSignedIn: true, profile: null });
    jest.mocked(addTemplateToPlan).mockResolvedValue({
      schedule: {
        schedule: {
          Wed: {
            type: "gym",
            focuses: ["Glutes & Legs"],
            exercises: [{ id: null, name: "Bodyweight Squat" }],
          },
        },
        updated_at: "2026-09-08T00:00:00Z",
      },
      message: "Added to Wed (merge)",
    });

    renderDetail();
    fireEvent.press(screen.getByTestId("session-template-add-to-plan"));
    fireEvent.press(screen.getByTestId("add-to-plan-day-Wed"));
    fireEvent.press(screen.getByTestId("add-to-plan-confirm"));
    await flushPromises();

    expect(addTemplateToPlan).toHaveBeenCalledWith("glutes-legs-warmup", {
      day: "Wed",
      mode: "replace",
      day_type: "gym",
    });
    expect(useWorkoutStore.getState().weeklySchedule.Wed?.exercises[0]?.name).toBe(
      "Bodyweight Squat",
    );
  });
});
