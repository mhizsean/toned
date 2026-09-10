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
import { router } from "expo-router";
import HomeScreen from "../index";
import { useWorkoutStore } from "../../store/workoutStore";
import { libraryItemsFromNames } from "../../types/library";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { getCalendarDayKey } from "../../utils/sessionHistory";
import { formatDate } from "../../constants/storage";
import { Session } from "../../types";
import { useSessionTemplateStore } from "../../store/sessionTemplateStore";
import { TEST_SESSION_TEMPLATES } from "../../test-utils/sessionTemplateFixtures";
import { useProfileStore } from "../../store/profileStore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SIGNUP_NUDGE_STORAGE_KEY } from "../../utils/signupNudge";
import { EMPTY_PROFILE } from "../../types/profile";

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
      navigate: jest.fn(),
      replace: jest.fn(),
    },
    useFocusEffect: (callback: () => void) => {
      React.useEffect(() => callback(), [callback]);
    },
  };
});

jest.mock("../../constants/planning", () => {
  const actual = jest.requireActual("../../constants/planning") as object;
  return {
    ...actual,
    getToday: () => "Wed",
  };
});

const TODAY_ISO = "2026-06-17T10:00:00.000Z";
const SAMPLE_DAY = new Date(2026, 5, 17, 12, 0, 0);
const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

async function flushPromises() {
  await act(async () => {
    await Promise.resolve();
  });
}

function renderHome() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <HomeScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

function resetStore() {
  useWorkoutStore.setState({
    sessions: [],
    activeSession: null,
    sessionSheetOpen: false,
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
  useProfileStore.setState({
    profile: null,
    loaded: true,
    isSignedIn: true,
  });
}

function setTodayPlan(
  overrides: Partial<{
    type: "gym" | "home" | "rest";
    focuses: ("Upper Body" | "Glutes & Legs")[];
    exercises: { name: string }[];
  }> = {},
) {
  useWorkoutStore.setState({
    weeklySchedule: {
      Wed: {
        type: overrides.type ?? "gym",
        focuses: overrides.focuses ?? ["Upper Body"],
        exercises: overrides.exercises ?? [{ name: "Push-Up" }],
      },
    },
  });
}

describe("HomeScreen", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(SAMPLE_DAY);
    jest.spyOn(Date, "now").mockReturnValue(1_700_000_000_000);
    await AsyncStorage.removeItem(SIGNUP_NUDGE_STORAGE_KEY);
    resetStore();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("renders the date, streak, and week tracker without home stats", () => {
    setTodayPlan();
    renderHome();

    expect(screen.getByTestId("home-date")).toHaveTextContent(formatDate());
    expect(screen.queryByText("Hi 👋🏾")).toBeNull();
    expect(screen.getByTestId("home-streak-chip")).toBeTruthy();
    expect(screen.getByTestId("week-progress-card")).toBeTruthy();
    expect(screen.queryByText("SESSIONS")).toBeNull();
    expect(screen.queryByText("PRs")).toBeNull();
    expect(screen.queryByTestId("home-quote-card")).toBeNull();
    expect(screen.getByTestId("quick-start-sessions")).toBeTruthy();
    expect(screen.queryByLabelText("How to use")).toBeNull();
  });

  it("shows quote for returning users and quick start for everyone", () => {
    setTodayPlan();
    useWorkoutStore.setState({
      sessions: [
        {
          id: "1",
          date: TODAY_ISO,
          exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
        },
      ],
    });

    renderHome();

    expect(screen.getByTestId("home-quote-card")).toBeTruthy();
    expect(screen.getByTestId("quick-start-sessions")).toBeTruthy();
    expect(screen.getByText("QUICK START SESSIONS")).toBeTruthy();
    expect(screen.getByTestId("quick-start-pre-workout")).toBeTruthy();
    expect(screen.getByText("Core & Posture Activation")).toBeTruthy();
  });

  it("shows quick start for new users without a top quote", () => {
    renderHome();

    expect(screen.queryByTestId("home-quote-card")).toBeNull();
    expect(screen.getByTestId("quick-start-sessions")).toBeTruthy();
    expect(screen.getByText("Core & Posture Activation")).toBeTruthy();
  });

  it("opens the featured template from quick start", () => {
    renderHome();
    fireEvent.press(screen.getByTestId("quick-start-cardio"));

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/session-template",
      params: { id: "steady-state-treadmill" },
    });
  });

  it("shows the empty today plan card when no day is scheduled", () => {
    renderHome();

    expect(screen.getByTestId("empty-today-plan-card")).toBeTruthy();
    expect(screen.getByText("NO PLAN SET FOR TODAY")).toBeTruthy();
    expect(screen.getByText("Set up your week →")).toBeTruthy();
    expect(screen.queryByTestId("today-plan-hero")).toBeNull();
    expect(screen.queryByTestId("week-progress-card")).toBeNull();
    expect(screen.getByTestId("get-started-timeline")).toBeTruthy();
    expect(screen.getByText("GET STARTED")).toBeTruthy();
    expect(screen.getByText("Add exercises to your library")).toBeTruthy();
    expect(screen.getByText(/only bad workout/i)).toBeTruthy();

    fireEvent.press(screen.getByText("Set up your week →"));
    expect(router.push).toHaveBeenCalledWith("/plan");
  });

  it("opens the library step from the get started timeline", () => {
    renderHome();

    fireEvent.press(screen.getByTestId("get-started-step-library"));
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/plan",
      params: { tab: "library" },
    });
  });

  it("opens the schedule step from the get started timeline", () => {
    useWorkoutStore.setState({
      libraryExercises: libraryItemsFromNames(["Push-Up"]),
    });
    renderHome();

    fireEvent.press(screen.getByTestId("get-started-step-schedule"));
    expect(router.push).toHaveBeenCalledWith("/plan");
  });

  it("shows the plan-set hero when today has a workout plan", () => {
    setTodayPlan({
      focuses: ["Glutes & Legs"],
      exercises: [
        { name: "Hip Thrust (Smith)" },
        { name: "RDL" },
        { name: "Cable Kickback" },
        { name: "Leg Press" },
      ],
    });

    renderHome();

    expect(screen.getByTestId("today-plan-hero")).toBeTruthy();
    expect(screen.getByText("GLUTES & LEGS")).toBeTruthy();
    expect(screen.getByText("Hip Thrust (Smith)")).toBeTruthy();
    expect(screen.getByText("+1 more")).toBeTruthy();
    expect(screen.getByText("START WITH TODAY'S PLAN")).toBeTruthy();
    expect(screen.getByText("START BLANK SESSION")).toBeTruthy();
  });

  it("starts a planned session from the hero card", async () => {
    setTodayPlan({
      exercises: [{ name: "Push-Up" }, { name: "Hip Thrust (Barbell)" }],
    });

    renderHome();
    fireEvent.press(screen.getByTestId("start-with-today-plan"));
    await flushPromises();

    expect(useWorkoutStore.getState().activeSession?.exercises).toEqual([
      { name: "Push-Up", sets: [] },
      { name: "Hip Thrust (Barbell)", sets: [] },
    ]);
    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(true);
  });

  it("starts a blank session from the hero card", async () => {
    setTodayPlan();

    renderHome();
    fireEvent.press(screen.getByTestId("start-blank-session"));
    await flushPromises();

    expect(useWorkoutStore.getState().activeSession?.exercises).toEqual([]);
    expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe("paused");
    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(true);
  });

  it("shows a library hint when today has a plan but library is empty", () => {
    useWorkoutStore.setState({ libraryExercises: [] });
    setTodayPlan();

    renderHome();

    expect(screen.getByText("Add exercises to your library to start")).toBeTruthy();
    expect(screen.queryByText("START BLANK SESSION")).toBeNull();
  });

  it("shows resume banner when a session is in progress", () => {
    setTodayPlan();
    useWorkoutStore.setState({
      activeSession: {
        id: "active-1",
        date: TODAY_ISO,
        exercises: [{ name: "Push-Up", sets: [] }],
        startedAt: TODAY_ISO,
        elapsedMs: 0,
        timerStatus: "paused",
      },
    });

    renderHome();

    expect(screen.getByText("SESSION IN PROGRESS")).toBeTruthy();
    expect(screen.getByText("1 exercise logged")).toBeTruthy();
    expect(screen.queryByTestId("today-plan-hero")).toBeNull();

    fireEvent.press(screen.getByText("RESUME →"));
    expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe(
      "running",
    );
    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(true);
  });

  it("shows done for today in the hero when finished", () => {
    setTodayPlan({
      exercises: [{ name: "Push-Up" }, { name: "Hip Thrust (Barbell)" }],
    });
    useWorkoutStore.setState({
      finishedForTodayDate: TODAY_ISO,
      sessions: [
        {
          id: "1",
          date: TODAY_ISO,
          exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
        },
      ],
    });

    renderHome();

    expect(screen.getByText("DONE FOR TODAY!")).toBeTruthy();
    expect(screen.getByText("LOG ANOTHER WORKOUT")).toBeTruthy();
    expect(screen.queryByText("START WITH TODAY'S PLAN")).toBeNull();
  });

  it("starts a blank session when logging another workout after finishing", async () => {
    setTodayPlan();
    useWorkoutStore.setState({
      finishedForTodayDate: TODAY_ISO,
      sessions: [
        {
          id: "1",
          date: TODAY_ISO,
          exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
        },
      ],
    });

    renderHome();
    fireEvent.press(screen.getByText("LOG ANOTHER WORKOUT"));
    await flushPromises();

    expect(useWorkoutStore.getState().activeSession?.exercises).toEqual([]);
    expect(useWorkoutStore.getState().finishedForTodayDate).toBeNull();
    expect(useWorkoutStore.getState().sessionSheetOpen).toBe(true);
  });

  it("does not show log another workout when the library is empty", () => {
    setTodayPlan();
    useWorkoutStore.setState({
      libraryExercises: [],
      finishedForTodayDate: TODAY_ISO,
      sessions: [
        {
          id: "1",
          date: TODAY_ISO,
          exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
        },
      ],
    });

    renderHome();

    expect(screen.getByText("DONE FOR TODAY!")).toBeTruthy();
    expect(screen.queryByText("LOG ANOTHER WORKOUT")).toBeNull();
  });

  it("shows rest day hero messaging", () => {
    setTodayPlan({ type: "rest", focuses: [], exercises: [] });

    renderHome();

    expect(screen.getByText("REST DAY")).toBeTruthy();
    expect(
      screen.getByText("Take it easy — recovery is part of the plan."),
    ).toBeTruthy();
    expect(screen.getByText("START BLANK SESSION")).toBeTruthy();
  });

  it("navigates to history when a recent session is tapped", () => {
    const sessions: Session[] = [
      {
        id: "recent-1",
        date: TODAY_ISO,
        exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
      },
    ];
    useWorkoutStore.setState({ sessions });

    renderHome();
    fireEvent.press(screen.getByText("1 exercise ›"));

    expect(router.navigate).toHaveBeenCalledWith({
      pathname: "/history",
      params: { expand: getCalendarDayKey(TODAY_ISO) },
    });
  });

  it("shows up to three recent sessions", () => {
    const sessions: Session[] = Array.from({ length: 4 }, (_, index) => ({
      id: `session-${index}`,
      date: TODAY_ISO,
      exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 10 }] }],
    }));
    useWorkoutStore.setState({ sessions });

    renderHome();

    expect(screen.getByText("RECENT SESSIONS")).toBeTruthy();
    expect(screen.getAllByText("1 exercise ›")).toHaveLength(3);
  });

  it("shows a signup nudge for guests after they have logged a session", async () => {
    useProfileStore.setState({
      isSignedIn: false,
      loaded: true,
      profile: null,
    });
    setTodayPlan();
    useWorkoutStore.setState({
      sessions: [
        {
          id: "1",
          date: TODAY_ISO,
          exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
        },
      ],
    });

    renderHome();
    await flushPromises();

    expect(screen.getByTestId("signup-nudge-card")).toBeTruthy();
    fireEvent.press(screen.getByTestId("signup-nudge-signup"));
    expect(router.push).toHaveBeenCalledWith("/auth/signup");
  });

  it("hides the signup nudge after Not now", async () => {
    useProfileStore.setState({
      isSignedIn: false,
      loaded: true,
      profile: { ...EMPTY_PROFILE },
    });
    setTodayPlan();
    useWorkoutStore.setState({
      sessions: [
        {
          id: "1",
          date: TODAY_ISO,
          exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
        },
      ],
    });

    renderHome();
    await flushPromises();
    expect(screen.getByTestId("signup-nudge-card")).toBeTruthy();

    fireEvent.press(screen.getByTestId("signup-nudge-dismiss"));
    await flushPromises();

    expect(screen.queryByTestId("signup-nudge-card")).toBeNull();
    expect(await AsyncStorage.getItem(SIGNUP_NUDGE_STORAGE_KEY)).toContain(
      "dismissedAt",
    );
  });
});
