import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { render, screen } from "@testing-library/react-native";
import ExerciseIllustrationPanel from "../ExerciseIllustrationPanel";
import { ThemeProvider } from "../../context/ThemeContext";
import type { ExerciseInfo } from "../../data/exerciseCatalogue";

const mockFindExercise = jest.fn();

jest.mock("../../utils/exerciseCatalogue", () => ({
  findExercise: (...args: unknown[]) => mockFindExercise(...args),
}));

const BASE_EXERCISE: ExerciseInfo = {
  name: "Hip Thrust (Barbell)",
  category: "Glutes & Legs",
  equipment: "Barbell",
  repLabel: "reps",
  muscles: ["Glutes"],
  steps: [],
  tips: [],
  mistakes: [],
};

function renderPanel(name = BASE_EXERCISE.name) {
  return render(
    <ThemeProvider>
      <ExerciseIllustrationPanel exerciseName={name} />
    </ThemeProvider>,
  );
}

describe("ExerciseIllustrationPanel", () => {
  beforeEach(() => {
    mockFindExercise.mockReset();
  });

  it("shows an empty media frame instead of dataset images", () => {
    mockFindExercise.mockReturnValue({
      ...BASE_EXERCISE,
      gifUrl: "https://example.com/hip-thrust.gif",
      imageUrl: "https://example.com/hip-thrust.jpg",
    });

    renderPanel();

    expect(screen.getByTestId("exercise-media-frame")).toBeTruthy();
    expect(screen.getAllByText("COMING SOON").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("exercise-illustration-gif")).toBeNull();
    expect(screen.queryByText(/No image\/gif/)).toBeNull();
  });

  it("shows the same empty frame when the exercise has no media", () => {
    mockFindExercise.mockReturnValue(BASE_EXERCISE);

    renderPanel();

    expect(screen.getByTestId("exercise-media-frame")).toBeTruthy();
    expect(screen.queryByTestId("exercise-illustration-gif")).toBeNull();
  });
});
