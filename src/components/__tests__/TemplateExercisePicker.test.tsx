import {
  describe,
  it,
  expect,
  beforeEach,
  jest,
} from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import TemplateExercisePicker from "../TemplateExercisePicker";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";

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

function renderPicker(
  props: Partial<React.ComponentProps<typeof TemplateExercisePicker>> = {},
) {
  const onClose = props.onClose ?? jest.fn();
  const onAddSelected = props.onAddSelected ?? jest.fn();
  return {
    onClose,
    onAddSelected,
    ...render(
      <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
        <ThemeProvider>
          <TemplateExercisePicker
            visible
            onClose={onClose}
            onAddSelected={onAddSelected}
            addedExercises={props.addedExercises ?? []}
            exercisePool={
              props.exercisePool ?? [
                "Glute Bridge (Bodyweight)",
                "Hip Thrust (Smith Machine)",
                "Romanian Deadlift (RDL)",
                "Push-Up",
              ]
            }
            categoryFilters={props.categoryFilters}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    ),
  };
}

describe("TemplateExercisePicker", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders multi-select UI", () => {
    renderPicker();

    expect(screen.getByText("Add Exercise")).toBeTruthy();
    expect(screen.getByText("Add Selected (0)")).toBeTruthy();
    expect(screen.getByText("All")).toBeTruthy();
    expect(screen.getByText("Glute Bridge (Bodyweight)")).toBeTruthy();
  });

  it("selects multiple exercises and adds them", () => {
    const { onAddSelected, onClose } = renderPicker();

    fireEvent.press(
      screen.getByTestId("template-exercise-option-Glute Bridge (Bodyweight)"),
    );
    fireEvent.press(
      screen.getByTestId("template-exercise-option-Romanian Deadlift (RDL)"),
    );

    expect(screen.getByText("Add Selected (2)")).toBeTruthy();

    fireEvent.press(screen.getByTestId("template-exercise-picker-add"));

    expect(onAddSelected).toHaveBeenCalledWith([
      "Glute Bridge (Bodyweight)",
      "Romanian Deadlift (RDL)",
    ]);
    expect(onClose).toHaveBeenCalled();
  });

  it("hides already added exercises", () => {
    renderPicker({
      addedExercises: ["Glute Bridge (Bodyweight)"],
    });

    expect(
      screen.queryByTestId("template-exercise-option-Glute Bridge (Bodyweight)"),
    ).toBeNull();
    expect(screen.getByText("Romanian Deadlift (RDL)")).toBeTruthy();
  });

  it("filters by muscle chip", () => {
    renderPicker();

    fireEvent.press(screen.getByTestId("template-exercise-filter-glutes"));

    expect(screen.getByText("Glute Bridge (Bodyweight)")).toBeTruthy();
    expect(screen.queryByText("Push-Up")).toBeNull();
  });

  it("uses focus categories as chips instead of muscle filters", () => {
    renderPicker({
      categoryFilters: ["Upper Body", "Core & Posture"],
      exercisePool: ["Push-Up", "Plank", "Hip Thrust (Smith Machine)"],
    });

    expect(screen.getByText("All")).toBeTruthy();
    expect(screen.getByText("Upper Body")).toBeTruthy();
    expect(screen.queryByText("Glutes")).toBeNull();
    expect(screen.getByText("Push-Up")).toBeTruthy();
    expect(screen.getByText("Plank")).toBeTruthy();
    expect(screen.queryByText("Hip Thrust (Smith Machine)")).toBeNull();

    fireEvent.press(screen.getByTestId("template-exercise-filter-upper body"));

    expect(screen.getByText("Push-Up")).toBeTruthy();
    expect(screen.queryByText("Plank")).toBeNull();
  });

  it("falls back to muscle filters when Full Body is selected", () => {
    renderPicker({
      categoryFilters: ["Full Body"],
      exercisePool: ["Push-Up", "Hip Thrust (Smith Machine)"],
    });

    expect(screen.getByText("All")).toBeTruthy();
    expect(screen.getByText("Glutes")).toBeTruthy();
    expect(screen.queryByText("Full Body")).toBeNull();
    expect(screen.getByText("Push-Up")).toBeTruthy();
    expect(screen.getByText("Hip Thrust (Smith Machine)")).toBeTruthy();
  });
});
