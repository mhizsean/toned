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
    expect(router.replace).toHaveBeenCalledWith({
      pathname: "/session-template",
      params: { id: "glutes-legs-warmup" },
    });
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
});
