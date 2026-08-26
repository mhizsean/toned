import {
  describe,
  it,
  expect,
  beforeEach,
  jest,
} from "@jest/globals";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";
import { router } from "expo-router";
import PlanScreen from "../plan";
import { useWorkoutStore } from "../../store/workoutStore";
import { useProfileStore } from "../../store/profileStore";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { syncRemoteCatalogue, syncCustomExercises } from "../../utils/exerciseCatalogue";
import { libraryItemNames, libraryItemsFromNames } from "../../types/library";
import { listAllExercises } from "../../api/exercises";
import type { ApiExercise } from "../../api/types/exercise";
import AsyncStorage from "@react-native-async-storage/async-storage";

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: ({ name }: { name: string }) =>
      React.createElement(Text, null, name),
  };
});

jest.mock("expo-router", () => {
  const React = require("react");
  return {
    router: {
      push: jest.fn(),
    },
    useLocalSearchParams: jest.fn(() => ({})),
    useFocusEffect: (callback: () => void) => {
      React.useEffect(() => callback(), [callback]);
    },
  };
});

jest.mock("../../api/exercises", () => ({
  listAllExercises: jest.fn(),
  listExercises: jest.fn(async () => ({ items: [], total: 0 })),
}));

const mockedListAllExercises = listAllExercises as jest.MockedFunction<
  typeof listAllExercises
>;

function apiExercise(
  id: string,
  name: string,
  bodyPart: string,
  equipment = "body weight",
): ApiExercise {
  return {
    id,
    name,
    category: bodyPart,
    body_part: bodyPart,
    equipment,
    target: null,
    media_id: null,
    muscle_group: null,
    secondary_muscles: [],
    instructions: null,
    instruction_steps: null,
    rep_label: "reps",
    exercise_type: "strength",
    tags: null,
    muscles: [bodyPart],
    steps: ["Do it"],
    tips: [],
    mistakes: [],
    is_custom: false,
    source: "exercises-dataset",
    user_id: null,
    extra: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  };
}

const REMOTE_LIBRARY = [
  apiExercise("arnold-press", "Arnold Press", "shoulders", "dumbbell"),
  apiExercise("push-up", "Push-Up", "chest", "body weight"),
  apiExercise("hip-thrust", "Hip Thrust (Barbell)", "upper legs", "barbell"),
];

jest.mock("../../constants/planning", () => {
  const actual = jest.requireActual("../../constants/planning") as {
    getToday: () => string;
    DAYS: readonly string[];
    getTypeBadge: (colors: import("../../constants/theme").ColorScheme) => Record<
      string,
      { label: string; color: string }
    >;
  };

  return {
    getToday: () => "Wed",
    DAYS: actual.DAYS,
    getTypeBadge: actual.getTypeBadge,
  };
});

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderPlan() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <PlanScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

async function openLibrary() {
  fireEvent.press(screen.getByText("LIBRARY"));
  await waitFor(() => {
    expect(screen.getByText("Arnold Press")).toBeTruthy();
  });
}

function resetStore() {
  useWorkoutStore.setState({
    sessions: [],
    activeSession: null,
    finishedForTodayDate: null,
    scheduleLoaded: false,
    libraryExercises: [],
    customExercises: [],
    weeklySchedule: {},
  });
  useProfileStore.setState({ isSignedIn: false, profile: null });
}

function signIn() {
  useProfileStore.setState({ isSignedIn: true });
}

describe("PlanScreen", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    mockedListAllExercises.mockResolvedValue(REMOTE_LIBRARY);
    syncRemoteCatalogue([]);
    syncCustomExercises([]);
    resetStore();
  });

  it("renders the schedule tab with all weekdays", () => {
    renderPlan();

    expect(screen.getByText("YOUR PLAN")).toBeTruthy();
    expect(screen.getByText("SCHEDULE")).toBeTruthy();
    expect(screen.getByTestId("schedule-week-navigator")).toBeTruthy();
    expect(screen.getByTestId("schedule-week-label")).toBeTruthy();
    expect(screen.getByTestId("schedule-day-card-Mon")).toBeTruthy();
    expect(screen.getByTestId("schedule-day-card-Sun")).toBeTruthy();
  });

  it("navigates weeks from the week navigator", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 12, 0, 0));

    try {
      renderPlan();
      expect(screen.getByText("WEEK 29 · JUL 2026")).toBeTruthy();

      fireEvent.press(screen.getByTestId("schedule-week-prev"));
      expect(screen.getByText("WEEK 28 · JUL 2026")).toBeTruthy();

      fireEvent.press(screen.getByTestId("schedule-week-next"));
      fireEvent.press(screen.getByTestId("schedule-week-next"));
      expect(screen.getByText("WEEK 30 · JUL 2026")).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it("scrolls within schedule when a week navigator day is pressed", () => {
    renderPlan();

    fireEvent.press(screen.getByTestId("schedule-week-day-Fri"));
    expect(router.push).not.toHaveBeenCalled();
  });

  it("resets to the current week when returning to schedule", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 12, 0, 0));

    try {
      renderPlan();
      expect(screen.getByText("WEEK 29 · JUL 2026")).toBeTruthy();

      fireEvent.press(screen.getByTestId("schedule-week-prev"));
      expect(screen.getByText("WEEK 28 · JUL 2026")).toBeTruthy();

      fireEvent.press(screen.getByText("LIBRARY"));
      fireEvent.press(screen.getByText("SCHEDULE"));
      expect(screen.getByText("WEEK 29 · JUL 2026")).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it("highlights today and shows configured schedule details", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 12, 0, 0)); // Wed

    try {
      useWorkoutStore.setState({
        weeklySchedule: {
          Wed: {
            type: "gym",
            focuses: ["Upper Body"],
            exercises: [{ name: "Push-Up" }, { name: "Hip Thrust (Barbell)" }],
          },
        },
      });

      renderPlan();

      expect(screen.getByText("TODAY")).toBeTruthy();
      expect(screen.getByText("UPPER BODY")).toBeTruthy();
      expect(screen.getByText("Push-Up")).toBeTruthy();
      expect(screen.getByText("Hip Thrust (Barbell)")).toBeTruthy();
      expect(screen.getByText("WED 15 Jul")).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it("shows setup prompt for days without a schedule", () => {
    renderPlan();

    expect(screen.getAllByText("Tap to plan this day")).toHaveLength(7);
  });

  it("shows setup prompt when a gym day has no focuses", () => {
    useWorkoutStore.setState({
      weeklySchedule: {
        Wed: {
          type: "gym",
          focuses: [],
          exercises: [],
        },
      },
    });

    renderPlan();

    expect(screen.getAllByText("Tap to plan this day")).toHaveLength(7);
    expect(screen.queryByText("No focus set")).toBeNull();
  });

  it("navigates to day setup when a day card is pressed", () => {
    renderPlan();

    fireEvent.press(screen.getByTestId("schedule-day-card-Wed"));

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/day-setup",
      params: { day: "Wed" },
    });
  });

  it("shows done summary when a day has logged sessions", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 12, 0, 0));

    try {
      useWorkoutStore.setState({
        weeklySchedule: {
          Mon: {
            type: "gym",
            focuses: ["Glutes & Legs"],
            exercises: [{ name: "Hip Thrust (Barbell)" }],
          },
        },
        sessions: [
          {
            id: "1",
            date: "2026-07-13T10:00:00",
            elapsedMs: 38 * 60 * 1000,
            exercises: [
              {
                name: "Hip Thrust (Barbell)",
                sets: [{ weight: 60, reps: 8 }],
              },
            ],
          },
        ],
      });

      renderPlan();

      expect(screen.getByText("✓ Done")).toBeTruthy();
      expect(screen.getByText("GLUTES & LEGS")).toBeTruthy();
      expect(screen.getByText("38 min · 1 set · 60kg top")).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it("marks today done using finishedForTodayDate", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 12, 0, 0));

    try {
      useWorkoutStore.setState({
        weeklySchedule: {
          Wed: {
            type: "gym",
            focuses: ["Upper Body"],
            exercises: [{ name: "Push-Up" }],
          },
        },
        finishedForTodayDate: "2026-07-15T18:00:00",
        sessions: [
          {
            id: "1",
            date: "2026-07-15T10:00:00",
            elapsedMs: 20 * 60 * 1000,
            exercises: [
              { name: "Push-Up", sets: [{ weight: 0, reps: 12 }] },
            ],
          },
        ],
      });

      renderPlan();

      expect(screen.getByText("✓ Done")).toBeTruthy();
      expect(screen.getByText("UPPER BODY")).toBeTruthy();
      expect(screen.queryByText("TODAY")).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it("does not mark a day done from an empty session", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 15, 12, 0, 0));

    try {
      useWorkoutStore.setState({
        weeklySchedule: {
          Mon: {
            type: "gym",
            focuses: ["Glutes & Legs"],
            exercises: [{ name: "Hip Thrust (Barbell)" }],
          },
        },
        sessions: [
          {
            id: "1",
            date: "2026-07-13T10:00:00",
            exercises: [{ name: "Hip Thrust (Barbell)", sets: [] }],
          },
        ],
      });

      renderPlan();

      expect(screen.queryByText("✓ Done")).toBeNull();
      expect(screen.getByText("Planned")).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it("shows rest day card copy", () => {
    useWorkoutStore.setState({
      weeklySchedule: {
        Thu: { type: "rest", focuses: [], exercises: [] },
      },
    });

    renderPlan();

    expect(screen.getByText("😴  REST")).toBeTruthy();
    expect(screen.getByText("Recovery · Walk · Stretch")).toBeTruthy();
  });

  it("shows the alphabetical library browse on the library tab", async () => {
    renderPlan();
    await openLibrary();

    expect(screen.getByText("YOUR LIBRARY")).toBeTruthy();
    expect(screen.getByTestId("library-browse")).toBeTruthy();
    expect(screen.getByTestId("library-search")).toBeTruthy();
    expect(screen.getByTestId("library-filter")).toBeTruthy();
    expect(screen.getByTestId("library-saved-pill")).toBeTruthy();
    expect(screen.getByText("Saved · 0")).toBeTruthy();
    expect(screen.getByText("Arnold Press")).toBeTruthy();
    expect(screen.getByText("Push-Up")).toBeTruthy();
    expect(screen.getByTestId("library-info-Arnold Press")).toBeTruthy();
    expect(screen.getByTestId("library-bookmark-Arnold Press")).toBeTruthy();
    expect(screen.getByTestId("library-index-bar")).toBeTruthy();
    expect(screen.getByTestId("library-index-A")).toBeTruthy();
    expect(screen.getByTestId("library-index-P")).toBeTruthy();
    expect(screen.getByTestId("library-index-#")).toBeTruthy();
    fireEvent.press(screen.getByTestId("library-index-P"));
  });

  it("does not show the bundled catalogue when the backend is unavailable", async () => {
    mockedListAllExercises.mockRejectedValue(new Error("network"));
    renderPlan();
    fireEvent.press(screen.getByText("LIBRARY"));

    await waitFor(() => {
      expect(screen.getByTestId("library-catalogue-fallback")).toBeTruthy();
    });
    expect(screen.queryByText("Arnold Press")).toBeNull();
    expect(screen.queryByText("Push-Up")).toBeNull();
  });

  it("filters the catalogue with search", async () => {
    renderPlan();
    await openLibrary();
    fireEvent.changeText(screen.getByTestId("library-search"), "push-up");

    expect(screen.getByText("Push-Up")).toBeTruthy();
    expect(screen.queryByText("Arnold Press")).toBeNull();
  });

  it("filters the catalogue by focus", async () => {
    renderPlan();
    await openLibrary();
    fireEvent.press(screen.getByTestId("library-filter"));
    fireEvent.press(screen.getByTestId("library-filter-Upper Body"));

    expect(screen.getByText("Push-Up")).toBeTruthy();
    expect(screen.queryByText("Hip Thrust (Barbell)")).toBeNull();
  });

  it("filters the catalogue by body part", async () => {
    renderPlan();
    await openLibrary();
    fireEvent.press(screen.getByTestId("library-filter"));
    fireEvent.press(screen.getByTestId("library-filter-body-chest"));

    expect(screen.getByText("Push-Up")).toBeTruthy();
    expect(screen.queryByText("Arnold Press")).toBeNull();
    expect(screen.queryByText("Hip Thrust (Barbell)")).toBeNull();
    expect(screen.getByLabelText("Filter by Chest")).toBeTruthy();
  });

  it("filters the catalogue by equipment", async () => {
    renderPlan();
    await openLibrary();
    fireEvent.press(screen.getByTestId("library-filter"));
    fireEvent.press(screen.getByTestId("library-filter-equipment-dumbbell"));

    expect(screen.getByText("Arnold Press")).toBeTruthy();
    expect(screen.queryByText("Push-Up")).toBeNull();
    expect(screen.queryByText("Hip Thrust (Barbell)")).toBeNull();
    expect(screen.getByLabelText("Filter by Dumbbell")).toBeTruthy();
  });

  it("prompts to sign in before bookmarking when logged out", async () => {
    const alertSpy = jest.spyOn(Alert, "alert");
    renderPlan();
    await openLibrary();
    fireEvent.press(screen.getByTestId("library-bookmark-Push-Up"));

    expect(alertSpy).toHaveBeenCalledWith(
      "Sign in to save",
      "Sign in to save exercises to your library.",
      expect.any(Array),
    );
    expect(
      libraryItemNames(useWorkoutStore.getState().libraryExercises),
    ).not.toContain("Push-Up");

    const buttons = alertSpy.mock.calls[0][2] as Array<{
      text: string;
      onPress?: () => void;
    }>;
    buttons.find((button) => button.text === "Sign in")?.onPress?.();
    expect(router.push).toHaveBeenCalledWith("/auth/login");
    alertSpy.mockRestore();
  });

  it("bookmarks an exercise into the saved library list", async () => {
    signIn();
    renderPlan();
    await openLibrary();
    fireEvent.press(screen.getByTestId("library-bookmark-Push-Up"));

    expect(libraryItemNames(useWorkoutStore.getState().libraryExercises)).toContain(
      "Push-Up",
    );
    expect(screen.getByText("Saved · 1")).toBeTruthy();

    fireEvent.press(screen.getByTestId("library-bookmark-Push-Up"));
    expect(
      libraryItemNames(useWorkoutStore.getState().libraryExercises),
    ).not.toContain("Push-Up");
    expect(screen.getByText("Saved · 0")).toBeTruthy();
  });

  it("opens the saved exercises sheet from the Saved pill", async () => {
    useWorkoutStore.setState({
      libraryExercises: libraryItemsFromNames(["Push-Up", "Arnold Press"]),
    });
    renderPlan();
    await openLibrary();
    fireEvent.press(screen.getByTestId("library-saved-pill"));

    expect(screen.getByTestId("saved-exercises-sheet")).toBeTruthy();
    expect(screen.getByText("YOUR SAVED")).toBeTruthy();
    expect(screen.getByText("2 exercises saved")).toBeTruthy();
    expect(screen.getByTestId("saved-row-Push-Up")).toBeTruthy();
    expect(screen.getByTestId("saved-row-Arnold Press")).toBeTruthy();
    expect(screen.getByTestId("saved-add-custom")).toBeTruthy();
  });

  it("unsaves an exercise from the saved sheet", async () => {
    useWorkoutStore.setState({
      libraryExercises: libraryItemsFromNames(["Push-Up"]),
    });
    renderPlan();
    await openLibrary();
    fireEvent.press(screen.getByTestId("library-saved-pill"));
    fireEvent.press(screen.getByTestId("saved-bookmark-Push-Up"));

    expect(useWorkoutStore.getState().libraryExercises).toEqual([]);
    expect(screen.getByText("NO SAVED EXERCISES")).toBeTruthy();
  });

  it("opens add custom exercise from the saved sheet", async () => {
    signIn();
    renderPlan();
    await openLibrary();
    fireEvent.press(screen.getByTestId("library-saved-pill"));
    fireEvent.press(screen.getByTestId("saved-add-custom"));

    expect(screen.getByText("ADD CUSTOM EXERCISE")).toBeTruthy();
    expect(screen.getByText("SAVE TO LIBRARY")).toBeTruthy();
  });

  it("opens exercise info from the saved sheet", async () => {
    useWorkoutStore.setState({
      libraryExercises: libraryItemsFromNames(["Push-Up"]),
    });
    renderPlan();
    await openLibrary();
    fireEvent.press(screen.getByTestId("library-saved-pill"));
    fireEvent.press(screen.getByTestId("saved-info-Push-Up"));

    expect(screen.getByText("HOW TO PERFORM")).toBeTruthy();
    expect(screen.getByText("Do it")).toBeTruthy();
  });

  it("shows custom notes from the saved info sheet", async () => {
    const custom = {
      id: null,
      name: "Nordic Curl",
      category: "Glutes & Legs" as const,
      equipment: "Ankle strap",
      repLabel: "reps" as const,
      notes: "Keep hips high.",
    };
    syncCustomExercises([custom]);
    useWorkoutStore.setState({
      customExercises: [custom],
      libraryExercises: [{ id: null, name: "Nordic Curl" }],
    });
    renderPlan();
    await openLibrary();
    fireEvent.press(screen.getByTestId("library-saved-pill"));
    fireEvent.press(screen.getByTestId("saved-info-Nordic Curl"));

    expect(screen.getByText("Keep hips high.")).toBeTruthy();
    expect(screen.getByText("Ankle strap")).toBeTruthy();
    expect(screen.getByTestId("exercise-info-edit")).toBeTruthy();
  });

  it("warns before deleting a custom exercise from saved", async () => {
    const custom = {
      id: null,
      name: "Nordic Curl",
      category: "Glutes & Legs" as const,
      equipment: "Ankle strap",
      repLabel: "reps" as const,
      notes: "",
    };
    syncCustomExercises([custom]);
    useWorkoutStore.setState({
      customExercises: [custom],
      libraryExercises: [{ id: null, name: "Nordic Curl" }],
    });
    const alertSpy = jest.spyOn(Alert, "alert");
    renderPlan();
    await openLibrary();
    fireEvent.press(screen.getByTestId("library-saved-pill"));
    fireEvent.press(screen.getByTestId("saved-bookmark-Nordic Curl"));

    expect(alertSpy).toHaveBeenCalled();
    const [title, message] = alertSpy.mock.calls[0];
    expect(String(title)).toMatch(/custom exercise/i);
    expect(String(message)).toMatch(/deletes it/i);
    expect(useWorkoutStore.getState().customExercises).toHaveLength(1);
  });

  it("opens edit custom from the saved sheet", async () => {
    signIn();
    const custom = {
      id: null,
      name: "Nordic Curl",
      category: "Glutes & Legs" as const,
      equipment: "Ankle strap",
      repLabel: "reps" as const,
      notes: "Keep hips high.",
    };
    syncCustomExercises([custom]);
    useWorkoutStore.setState({
      customExercises: [custom],
      libraryExercises: [{ id: null, name: "Nordic Curl" }],
    });
    renderPlan();
    await openLibrary();
    fireEvent.press(screen.getByTestId("library-saved-pill"));
    fireEvent.press(screen.getByTestId("saved-edit-Nordic Curl"));

    expect(screen.getByText("EDIT CUSTOM EXERCISE")).toBeTruthy();
    expect(screen.getByDisplayValue("Nordic Curl")).toBeTruthy();
    expect(screen.getByDisplayValue("Ankle strap")).toBeTruthy();
    expect(screen.getByDisplayValue("Keep hips high.")).toBeTruthy();
    expect(screen.getByText("SAVE CHANGES")).toBeTruthy();
  });
});
