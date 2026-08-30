import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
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

  it("shows the dataset gif when gifUrl is present", () => {
    mockFindExercise.mockReturnValue({
      ...BASE_EXERCISE,
      gifUrl: "https://example.com/hip-thrust.gif",
      imageUrl: "https://example.com/hip-thrust.jpg",
    });

    renderPanel();

    expect(screen.getByTestId("exercise-illustration-gif").props.source).toEqual({
      uri: "https://example.com/hip-thrust.gif",
    });
    expect(screen.queryByText("GLUTES & LEGS")).toBeNull();
  });

  it("falls back to the still image when the gif fails", () => {
    mockFindExercise.mockReturnValue({
      ...BASE_EXERCISE,
      gifUrl: "https://example.com/hip-thrust.gif",
      imageUrl: "https://example.com/hip-thrust.jpg",
    });

    renderPanel();
    fireEvent(screen.getByTestId("exercise-illustration-gif"), "error");

    expect(screen.getByTestId("exercise-illustration-gif").props.source).toEqual({
      uri: "https://example.com/hip-thrust.jpg",
    });
  });

  it("shows a compact empty state when the exercise has no media", () => {
    mockFindExercise.mockReturnValue(BASE_EXERCISE);

    renderPanel();

    expect(screen.queryByTestId("exercise-illustration-gif")).toBeNull();
    expect(screen.getByText("No image/gif found")).toBeTruthy();
  });

  it("shows a compact empty state when every media url fails", () => {
    mockFindExercise.mockReturnValue({
      ...BASE_EXERCISE,
      gifUrl: "https://example.com/missing.gif",
    });

    renderPanel();
    fireEvent(screen.getByTestId("exercise-illustration-gif"), "error");

    expect(screen.queryByTestId("exercise-illustration-gif")).toBeNull();
    expect(screen.getByText("No image/gif found")).toBeTruthy();
  });
});
