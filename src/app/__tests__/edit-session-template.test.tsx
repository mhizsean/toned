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
import { router, useLocalSearchParams } from "expo-router";
import EditSessionTemplateScreen from "../edit-session-template";
import { useWorkoutStore } from "../../store/workoutStore";
import { useProfileStore } from "../../store/profileStore";
import { libraryItemsFromNames } from "../../types/library";
import { useSessionTemplateStore } from "../../store/sessionTemplateStore";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { TEST_SESSION_TEMPLATES } from "../../test-utils/sessionTemplateFixtures";
import * as templatesApi from "../../api/templates";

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
    push: jest.fn(),
    replace: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
  useLocalSearchParams: jest.fn(),
}));

jest.mock("../../components/TemplateExercisePicker", () => {
  const React = require("react");
  const { Pressable, Text } = require("react-native");
  return function MockTemplateExercisePicker({
    visible,
    onAddSelected,
  }: {
    visible: boolean;
    onAddSelected: (names: string[]) => void;
  }) {
    if (!visible) return null;
    return React.createElement(
      Pressable,
      {
        testID: "mock-exercise-picker",
        onPress: () => onAddSelected(["Push-Up"]),
      },
      React.createElement(Text, null, "Pick Push-Up"),
    );
  };
});

const mockUseLocalSearchParams = useLocalSearchParams as jest.MockedFunction<
  typeof useLocalSearchParams
>;

async function flushPromises() {
  await act(async () => {
    await Promise.resolve();
  });
}

function renderEdit() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <EditSessionTemplateScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("EditSessionTemplateScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseLocalSearchParams.mockReturnValue({
      id: "glutes-legs-warmup",
    });
    useWorkoutStore.setState({
      libraryExercises: libraryItemsFromNames([
        "Push-Up",
        "Hip Thrust (Smith Machine)",
      ]),
    });
    useSessionTemplateStore.setState({
      catalogue: TEST_SESSION_TEMPLATES,
      overrides: {},
      cloudIds: {},
      loaded: true,
    });
    useProfileStore.setState({ isSignedIn: true });
    jest.spyOn(templatesApi, "saveTemplateCopy").mockResolvedValue({
      id: "cloud-copy-1",
      title: "Glutes & Legs – Full Warmup",
      emoji: "🍑",
      description: "",
      focus: "Glutes & Legs",
      category: "pre-workout",
      source: "user",
      duration_min: 10,
      sort_order: 10,
      exercises: [],
      user_id: "user-1",
      origin_id: "glutes-legs-warmup",
      created_at: "2026-08-27T00:00:00.000Z",
      updated_at: "2026-08-27T00:00:00.000Z",
    });
    jest.spyOn(templatesApi, "updateTemplate").mockImplementation(
      async (id, body) => ({
        id,
        title: body.title ?? "Updated",
        emoji: body.emoji ?? "🍑",
        description: body.description ?? "",
        focus: body.focus ?? "Glutes & Legs",
        category: body.category ?? "pre-workout",
        source: "user",
        duration_min: body.duration_min ?? 10,
        sort_order: 10,
        exercises: body.exercises ?? [],
        user_id: "user-1",
        origin_id: "glutes-legs-warmup",
        created_at: "2026-08-27T00:00:00.000Z",
        updated_at: "2026-08-27T00:00:00.000Z",
      }),
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("renders the edit form", () => {
    renderEdit();

    expect(screen.getByText("Edit Template")).toBeTruthy();
    expect(screen.getByTestId("edit-template-name").props.value).toBe(
      "Glutes & Legs – Full Warmup",
    );
    expect(screen.getByText("Glute Bridge")).toBeTruthy();
    expect(screen.getByText("5")).toBeTruthy();
    expect(screen.queryByTestId("edit-template-unsaved")).toBeTruthy();
  });

  it("marks unsaved when the name changes", () => {
    renderEdit();

    fireEvent.changeText(
      screen.getByTestId("edit-template-name"),
      "My Leg Day Warmup",
    );

    expect(screen.getByText("Unsaved")).toBeTruthy();
  });

  it("returns to the template when cancel is pressed without edits", () => {
    renderEdit();

    fireEvent.press(screen.getByTestId("edit-template-back"));

    expect(router.back).toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("replaces to the template when cancel is pressed with no history", () => {
    (router.canGoBack as jest.Mock).mockReturnValue(false);
    renderEdit();

    fireEvent.press(screen.getByTestId("edit-template-cancel"));

    expect(router.back).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith({
      pathname: "/session-template",
      params: { id: "glutes-legs-warmup", fromTab: undefined },
    });
  });

  it("removes an exercise and saves the override", async () => {
    renderEdit();

    fireEvent.press(screen.getByTestId("edit-template-remove-0"));
    expect(screen.queryByText("Glute Bridge")).toBeNull();
    expect(screen.getByText("Unsaved")).toBeTruthy();

    fireEvent.press(screen.getByTestId("edit-template-save"));
    await flushPromises();

    expect(
      useSessionTemplateStore.getState().overrides["glutes-legs-warmup"]
        ?.exercises[0]?.name,
    ).toBe("Banded Lateral Walk");
    expect(
      useSessionTemplateStore.getState().overrides["glutes-legs-warmup"]
        ?.source,
    ).toBe("saved");
    expect(router.back).toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("adds an exercise from the picker", () => {
    renderEdit();

    fireEvent.press(screen.getByTestId("edit-template-add"));
    fireEvent.press(screen.getByTestId("mock-exercise-picker"));

    expect(screen.getByText("Push-Up")).toBeTruthy();
    expect(screen.getByText("Unsaved")).toBeTruthy();
  });

  it("reorders a selected exercise", () => {
    renderEdit();

    fireEvent.press(screen.getByTestId("edit-template-exercise-0"));
    fireEvent.press(screen.getByTestId("edit-template-move-down-0"));

    expect(screen.getByTestId("edit-template-exercise-0")).toBeTruthy();
    expect(screen.getByText("Unsaved")).toBeTruthy();
    expect(
      screen.getByTestId("edit-template-exercise-0").props.children,
    ).toBeTruthy();
  });

  it("edits a cardio protocol with time and effort instead of sets", async () => {
    mockUseLocalSearchParams.mockReturnValue({ id: "hiit-bike" });
    renderEdit();

    expect(screen.getByText("Edit Template")).toBeTruthy();
    expect(screen.getByText("PROTOCOL")).toBeTruthy();
    expect(screen.getByTestId("edit-template-machine").props.value).toBe(
      "Assault Bike",
    );
    expect(screen.getByTestId("edit-template-total")).toHaveTextContent(
      "10 min · 3",
    );
    expect(screen.getByText("+ Add Block")).toBeTruthy();
    expect(screen.queryByText("+ Add Exercise")).toBeNull();
    expect(screen.getByText("15s pick-up / 45s easy × 6")).toBeTruthy();

    fireEvent.press(screen.getByTestId("edit-template-sets-0"));
    expect(screen.getByText("Edit block")).toBeTruthy();
    fireEvent.press(screen.getByTestId("edit-cardio-minutes-plus"));
    fireEvent.press(screen.getByTestId("edit-cardio-effort-Speed"));
    fireEvent.press(screen.getByTestId("edit-cardio-apply"));

    expect(screen.getByTestId("edit-template-total")).toHaveTextContent(
      "11 min · 3",
    );
    expect(screen.getByText("3 min · Speed 3")).toBeTruthy();

    fireEvent.press(screen.getByTestId("edit-template-add"));
    expect(screen.getByTestId("edit-template-total")).toHaveTextContent(
      "14 min · 4",
    );

    fireEvent.press(screen.getByTestId("edit-template-save"));
    await flushPromises();

    const saved =
      useSessionTemplateStore.getState().overrides["hiit-bike"];
    expect(saved?.durationMin).toBe(14);
    expect(saved?.exercises[0]?.durationMin).toBe(3);
    expect(saved?.exercises[0]?.effortLabel).toBe("Speed");
    expect(saved?.exercises).toHaveLength(4);
    expect(router.back).toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("lets a cardio block use seconds and decimal speed", () => {
    mockUseLocalSearchParams.mockReturnValue({ id: "hiit-bike" });
    renderEdit();

    fireEvent.press(screen.getByTestId("edit-template-sets-0"));
    fireEvent.changeText(screen.getByTestId("edit-cardio-minutes-input"), "1");
    fireEvent.changeText(screen.getByTestId("edit-cardio-seconds-input"), "30");
    fireEvent.changeText(screen.getByTestId("edit-cardio-level-input"), "3.5");
    fireEvent.press(screen.getByTestId("edit-cardio-effort-Speed"));
    fireEvent.press(screen.getByTestId("edit-cardio-phase-Rest"));
    fireEvent.press(screen.getByTestId("edit-cardio-apply"));

    expect(screen.getByText("Rest")).toBeTruthy();
    expect(screen.getByText("1:30 · Speed 3.5")).toBeTruthy();
    expect(screen.getByTestId("edit-template-total")).toHaveTextContent(
      "9:30 · 3",
    );
  });
});
