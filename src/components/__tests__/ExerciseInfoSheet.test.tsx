import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import ExerciseInfoSheet from "../ExerciseInfoSheet";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { ExerciseInfo } from "../../data/exerciseCatalogue";

const mockFindExercise = jest.fn();

jest.mock("../../utils/exerciseCatalogue", () => {
  const actual = jest.requireActual("../../utils/exerciseCatalogue") as {
    formatRepLabel: (label: string) => string;
  };
  return {
    findExercise: (...args: unknown[]) => mockFindExercise(...args),
    formatRepLabel: actual.formatRepLabel,
  };
});

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const BASE_EXERCISE: ExerciseInfo = {
  id: "0002",
  name: "45° side bend",
  category: "Core & Posture",
  bodyPart: "Waist",
  equipment: "Body Weight",
  repLabel: "reps",
  muscles: ["Abs", "Obliques"],
  steps: ["Stand tall", "Bend to the side"],
  tips: [],
  mistakes: [],
  gifUrl: "https://example.com/side-bend.gif",
  imageUrl: "https://example.com/side-bend.jpg",
  attribution: "© Gym visual — https://gymvisual.com/",
};

function renderSheet(name = BASE_EXERCISE.name) {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <ExerciseInfoSheet exerciseName={name} onClose={jest.fn()} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("ExerciseInfoSheet", () => {
  beforeEach(() => {
    mockFindExercise.mockReset();
  });

  it("shows the gif and hides empty tips and mistakes", () => {
    mockFindExercise.mockReturnValue(BASE_EXERCISE);
    renderSheet();

    expect(screen.getByTestId("exercise-media")).toBeTruthy();
    expect(screen.getByTestId("exercise-media-image").props.source).toEqual({
      uri: BASE_EXERCISE.gifUrl,
    });
    expect(screen.getByText("© Gym visual — https://gymvisual.com/")).toBeTruthy();
    expect(screen.getByText("HOW TO PERFORM")).toBeTruthy();
    expect(screen.getByText("Body Weight")).toBeTruthy();
    expect(screen.getByText("Abs")).toBeTruthy();
    expect(screen.getByText("Obliques")).toBeTruthy();
    expect(screen.queryByText("Core & Posture")).toBeNull();
    expect(screen.queryByText("Reps")).toBeNull();
    expect(screen.queryByText("TIPS")).toBeNull();
    expect(screen.queryByText("COMMON MISTAKES")).toBeNull();
  });

  it("shows custom notes, equipment, and an edit action", () => {
    mockFindExercise.mockReturnValue({
      ...BASE_EXERCISE,
      name: "Nordic Curl",
      isCustom: true,
      equipment: "Ankle strap",
      steps: ["Keep hips high."],
      muscles: [],
      gifUrl: undefined,
      imageUrl: undefined,
    });
    const onEditCustom = jest.fn();
    render(
      <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
        <ThemeProvider>
          <ExerciseInfoSheet
            exerciseName="Nordic Curl"
            onClose={jest.fn()}
            onEditCustom={onEditCustom}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    );

    expect(screen.getByText("Nordic Curl")).toBeTruthy();
    expect(screen.getByText("Ankle strap")).toBeTruthy();
    expect(screen.getByText("Keep hips high.")).toBeTruthy();
    expect(screen.getByTestId("exercise-info-edit")).toBeTruthy();
    fireEvent.press(screen.getByTestId("exercise-info-edit"));
    expect(onEditCustom).toHaveBeenCalledWith("Nordic Curl");
  });

  it("renders tips and mistakes when the catalogue has them", () => {
    mockFindExercise.mockReturnValue({
      ...BASE_EXERCISE,
      tips: ["Keep ribs down"],
      mistakes: ["Leaning forward"],
    });
    renderSheet();

    expect(screen.getByText("TIPS")).toBeTruthy();
    expect(screen.getByText("Keep ribs down")).toBeTruthy();
    expect(screen.getByText("COMMON MISTAKES")).toBeTruthy();
    expect(screen.getByText("Leaning forward")).toBeTruthy();
  });
});
