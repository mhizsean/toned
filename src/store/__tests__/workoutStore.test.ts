import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  jest,
} from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useWorkoutStore } from "../workoutStore";
import { useProfileStore } from "../profileStore";
import { findExercise, syncCustomExercises } from "../../utils/exerciseCatalogue";
import { libraryItemsFromNames } from "../../types/library";
import {
  clearDaySchedule as apiClearDaySchedule,
  getSchedule as apiGetSchedule,
  replaceSchedule as apiReplaceSchedule,
  upsertDaySchedule as apiUpsertDaySchedule,
} from "../../api/schedule";
import { getLibrary as apiGetLibrary } from "../../api/library";
import { listCustomExercises as apiListCustomExercises } from "../../api/exercises";
import {
  createWorkout as apiCreateWorkout,
  deleteWorkout as apiDeleteWorkout,
  listAllWorkouts as apiListAllWorkouts,
} from "../../api/workouts";
import type { WorkoutLogRead } from "../../api/types/workouts";

jest.mock("../../api/schedule", () => ({
  getSchedule: jest.fn(async () => ({ schedule: {}, updated_at: null })),
  replaceSchedule: jest.fn(async () => ({ schedule: {}, updated_at: null })),
  upsertDaySchedule: jest.fn(async () => ({ schedule: {}, updated_at: null })),
  clearDaySchedule: jest.fn(async () => ({ schedule: {}, updated_at: null })),
}));

jest.mock("../../api/library", () => ({
  addLibraryItem: jest.fn(async () => ({ items: [], updated_at: null })),
  removeLibraryItem: jest.fn(async () => ({ items: [], updated_at: null })),
  getLibrary: jest.fn(async () => ({ items: [], updated_at: null })),
  replaceLibrary: jest.fn(async () => ({ items: [], updated_at: null })),
}));

jest.mock("../../api/exercises", () => ({
  createCustomExercise: jest.fn(),
  deleteCustomExercise: jest.fn(),
  listCustomExercises: jest.fn(async () => []),
  updateCustomExercise: jest.fn(),
}));

jest.mock("../../api/workouts", () => ({
  createWorkout: jest.fn(async () => ({
    id: "session-1",
    user_id: "user-1",
    client_id: "session-1",
    date: "2026-09-08T12:00:00.000Z",
    elapsed_ms: 0,
    exercises: [],
    created_at: "2026-09-08T12:00:00.000Z",
    updated_at: "2026-09-08T12:00:00.000Z",
  })),
  deleteWorkout: jest.fn(async () => undefined),
  listAllWorkouts: jest.fn(async () => []),
}));

const ACTIVE_SESSION_KEY = "toned_active_session";
const CUSTOM_EXERCISES_KEY = "toned_custom_exercises";
const FINISHED_FOR_TODAY_KEY = "toned_finished_for_today";

function resetStore() {
  syncCustomExercises([]);
  useWorkoutStore.setState({
    sessions: [],
    activeSession: null,
    sessionSheetOpen: false,
    finishedForTodayDate: null,
    scheduleLoaded: false,
    libraryExercises: [],
    customExercises: [],
    weeklySchedule: {},
  });
}

function flushPromises() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("workoutStore", () => {
  beforeEach(async () => {
    jest.spyOn(Date, "now").mockReturnValue(1_700_000_000_000);
    await AsyncStorage.clear();
    resetStore();
    useProfileStore.setState({
      profile: null,
      loaded: true,
      isSignedIn: false,
    });
    jest.mocked(apiGetSchedule).mockResolvedValue({
      schedule: {},
      updated_at: null,
    });
    jest.mocked(apiReplaceSchedule).mockResolvedValue({
      schedule: {},
      updated_at: null,
    });
    jest.mocked(apiUpsertDaySchedule).mockResolvedValue({
      schedule: {},
      updated_at: null,
    });
    jest.mocked(apiClearDaySchedule).mockResolvedValue({
      schedule: {},
      updated_at: null,
    });
    jest.mocked(apiGetLibrary).mockResolvedValue({
      items: [],
      updated_at: null,
    });
    jest.mocked(apiListCustomExercises).mockResolvedValue([]);
    jest.mocked(apiCreateWorkout).mockClear();
    jest.mocked(apiDeleteWorkout).mockClear();
    jest.mocked(apiListAllWorkouts).mockReset();
    jest.mocked(apiListAllWorkouts).mockResolvedValue([]);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("active session", () => {
    it("starts a session and persists it", async () => {
      await AsyncStorage.setItem(FINISHED_FOR_TODAY_KEY, new Date().toISOString());
      useWorkoutStore.setState({ finishedForTodayDate: new Date().toISOString() });

      useWorkoutStore.getState().startSession();
      await flushPromises();

      const { activeSession, finishedForTodayDate } = useWorkoutStore.getState();
      expect(activeSession?.id).toBe("1700000000000");
      expect(activeSession?.exercises).toEqual([]);
      expect(activeSession?.timerStatus).toBe("paused");
      expect(activeSession?.elapsedMs).toBe(0);
      expect(activeSession?.startedAt).toBeTruthy();
      expect(useWorkoutStore.getState().sessionSheetOpen).toBe(true);
      expect(finishedForTodayDate).toBeNull();

      const stored = await AsyncStorage.getItem(ACTIVE_SESSION_KEY);
      expect(JSON.parse(stored!)).toMatchObject({
        id: "1700000000000",
        timerStatus: "paused",
      });
    });

    it("restores an active session on load", async () => {
      const session = {
        id: "active-1",
        date: "2026-06-17T10:00:00.000Z",
        exercises: [
          { name: "Push-Up", sets: [{ weight: 0, reps: 12 }] },
        ],
      };
      await AsyncStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));

      await useWorkoutStore.getState().loadActiveSession();

      expect(useWorkoutStore.getState().activeSession).toEqual({
        ...session,
        startedAt: "2026-06-17T10:00:00.000Z",
        elapsedMs: 0,
        timerStatus: "paused",
      });
    });

    it("starts the timer when the first exercise is added to a blank session", () => {
      useWorkoutStore.getState().startSession();
      expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe(
        "paused",
      );

      useWorkoutStore.getState().addExercise("Push-Up");

      expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe(
        "running",
      );
    });

    it("does not resume a blank session until an exercise is added", () => {
      useWorkoutStore.getState().startSession();
      useWorkoutStore.getState().resumeSessionTimer();

      expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe(
        "paused",
      );
      expect(useWorkoutStore.getState().activeSession?.exercises).toEqual([]);
    });

    it("starts a planned session with the timer running", () => {
      useWorkoutStore.getState().startSession([{ name: "Push-Up", sets: [] }]);

      expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe(
        "running",
      );
      expect(useWorkoutStore.getState().activeSession?.exercises).toHaveLength(1);
    });

    it("canonicalizes exercise names when starting with a plan", () => {
      useWorkoutStore.getState().startSession([
        { name: "RDL", sets: [] },
      ]);

      expect(useWorkoutStore.getState().activeSession?.exercises[0].name).toBe(
        "Romanian Deadlift (RDL)",
      );
    });

    it("adds exercises and sets to the active session", async () => {
      useWorkoutStore.getState().startSession();
      useWorkoutStore.getState().addExercise("Push-Up");
      useWorkoutStore.getState().addSet(0, { weight: 0, reps: 15 });

      const exercise = useWorkoutStore.getState().activeSession?.exercises[0];
      expect(exercise?.name).toBe("Push-Up");
      expect(exercise?.sets).toEqual([{ weight: 0, reps: 15 }]);
    });

    it("removes sets from the active session", () => {
      useWorkoutStore.getState().startSession([
        { name: "Push-Up", sets: [{ weight: 0, reps: 10 }, { weight: 0, reps: 12 }] },
      ]);

      useWorkoutStore.getState().removeSet(0, 0);

      expect(useWorkoutStore.getState().activeSession?.exercises[0].sets).toEqual([
        { weight: 0, reps: 12 },
      ]);
    });

    it("discards the active session and clears storage", async () => {
      useWorkoutStore.getState().startSession();
      await flushPromises();

      useWorkoutStore.getState().discardSession();
      await flushPromises();

      expect(useWorkoutStore.getState().activeSession).toBeNull();
      expect(useWorkoutStore.getState().sessionSheetOpen).toBe(false);
      expect(await AsyncStorage.getItem(ACTIVE_SESSION_KEY)).toBeNull();
    });

    it("opens and minimizes the session sheet without pausing", () => {
      useWorkoutStore.getState().startSession([{ name: "Push-Up", sets: [] }]);

      expect(useWorkoutStore.getState().sessionSheetOpen).toBe(true);
      expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe(
        "running",
      );

      useWorkoutStore.getState().minimizeSessionSheet();
      expect(useWorkoutStore.getState().sessionSheetOpen).toBe(false);
      expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe(
        "running",
      );

      useWorkoutStore.getState().openSessionSheet();
      expect(useWorkoutStore.getState().sessionSheetOpen).toBe(true);
      expect(useWorkoutStore.getState().activeSession?.timerStatus).toBe(
        "running",
      );
    });

    it("does not open the sheet when there is no active session", () => {
      useWorkoutStore.getState().openSessionSheet();
      expect(useWorkoutStore.getState().sessionSheetOpen).toBe(false);
    });

    it("pauses and resumes the session timer", () => {
      const start = "2026-07-14T10:00:00.000Z";
      useWorkoutStore.setState({
        activeSession: {
          id: "timer-1",
          date: start,
          exercises: [{ name: "Push-Up", sets: [] }],
          startedAt: start,
          elapsedMs: 0,
          timerStatus: "running",
        },
      });

      jest
        .spyOn(Date, "now")
        .mockReturnValue(Date.parse("2026-07-14T10:00:10.000Z"));
      useWorkoutStore.getState().pauseSessionTimer();

      const paused = useWorkoutStore.getState().activeSession;
      expect(paused?.timerStatus).toBe("paused");
      expect(paused?.elapsedMs).toBe(10_000);

      jest
        .spyOn(Date, "now")
        .mockReturnValue(Date.parse("2026-07-14T10:05:00.000Z"));
      useWorkoutStore.getState().resumeSessionTimer();

      const resumed = useWorkoutStore.getState().activeSession;
      expect(resumed?.timerStatus).toBe("running");
      expect(resumed?.elapsedMs).toBe(10_000);
      expect(resumed?.startedAt).toBe("2026-07-14T10:05:00.000Z");
    });
  });

  describe("finishSession", () => {
    it("saves only exercises with sets and clears the active session", async () => {
      useWorkoutStore.getState().startSession([
        { name: "Push-Up", sets: [{ weight: 0, reps: 12 }] },
        { name: "Plank", sets: [] },
      ]);

      await useWorkoutStore.getState().finishSession();

      const { sessions, activeSession } = useWorkoutStore.getState();
      expect(activeSession).toBeNull();
      expect(sessions).toHaveLength(1);
      expect(sessions[0].exercises).toEqual([
        { name: "Push-Up", sets: [{ weight: 0, reps: 12 }] },
      ]);
      expect(sessions[0].timerStatus).toBe("stopped");
      expect(typeof sessions[0].elapsedMs).toBe("number");

      const stored = await AsyncStorage.getItem("toned_sessions");
      expect(JSON.parse(stored!)).toHaveLength(1);
      expect(await AsyncStorage.getItem(ACTIVE_SESSION_KEY)).toBeNull();
      expect(useWorkoutStore.getState().finishedForTodayDate).not.toBeNull();
      expect(await AsyncStorage.getItem(FINISHED_FOR_TODAY_KEY)).not.toBeNull();
    });

    it("does nothing when no sets were logged", async () => {
      useWorkoutStore.getState().startSession([
        { name: "Push-Up", sets: [] },
      ]);

      await useWorkoutStore.getState().finishSession();

      expect(useWorkoutStore.getState().sessions).toEqual([]);
      expect(useWorkoutStore.getState().activeSession).not.toBeNull();
    });
  });

  describe("sessions", () => {
    it("loads and migrates stored sessions", async () => {
      await AsyncStorage.setItem(
        "toned_sessions",
        JSON.stringify([
          {
            id: "1",
            date: "2026-06-01",
            exercises: [{ name: "RDL", sets: [{ weight: 60, reps: 10 }] }],
          },
        ]),
      );

      await useWorkoutStore.getState().loadSessions();

      expect(useWorkoutStore.getState().sessions[0].exercises[0].name).toBe(
        "Romanian Deadlift (RDL)",
      );
    });

    it("deletes a session and updates storage", async () => {
      useWorkoutStore.setState({
        sessions: [
          { id: "1", date: "2026-06-01", exercises: [] },
          { id: "2", date: "2026-06-02", exercises: [] },
        ],
      });

      await useWorkoutStore.getState().deleteSession("1");

      expect(useWorkoutStore.getState().sessions).toHaveLength(1);
      expect(useWorkoutStore.getState().sessions[0].id).toBe("2");

      const stored = JSON.parse((await AsyncStorage.getItem("toned_sessions"))!);
      expect(stored).toHaveLength(1);
    });

    it("clears a stale finished-for-today flag when sessions were already deleted", async () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date("2026-06-17T12:00:00.000Z"));
      await AsyncStorage.setItem(
        FINISHED_FOR_TODAY_KEY,
        "2026-06-17T10:00:00.000Z",
      );

      await useWorkoutStore.getState().loadSessions();

      expect(useWorkoutStore.getState().finishedForTodayDate).toBeNull();
      expect(await AsyncStorage.getItem(FINISHED_FOR_TODAY_KEY)).toBeNull();
      jest.useRealTimers();
    });

    it("deletes all sessions for a day and clears finished-for-today for that day", async () => {
      useWorkoutStore.setState({
        sessions: [
          { id: "1", date: "2026-06-17T08:00:00.000Z", exercises: [] },
          { id: "2", date: "2026-06-17T18:00:00.000Z", exercises: [] },
          { id: "3", date: "2026-06-16T10:00:00.000Z", exercises: [] },
        ],
        finishedForTodayDate: "2026-06-17T10:00:00.000Z",
      });

      await useWorkoutStore.getState().deleteSessionsForDay("2026-06-17");

      expect(useWorkoutStore.getState().sessions).toHaveLength(1);
      expect(useWorkoutStore.getState().sessions[0].id).toBe("3");
      expect(useWorkoutStore.getState().finishedForTodayDate).toBeNull();
      expect(await AsyncStorage.getItem(FINISHED_FOR_TODAY_KEY)).toBeNull();
    });

    it("clears an in-progress active session when deleting that day", async () => {
      const activeSession = {
        id: "active-1",
        date: "2026-06-17T12:00:00.000Z",
        exercises: [{ name: "Push-Up", sets: [] }],
      };
      useWorkoutStore.setState({
        sessions: [
          {
            id: "1",
            date: "2026-06-17T08:00:00.000Z",
            exercises: [{ name: "Bench Press (Barbell)", sets: [{ weight: 60, reps: 8 }] }],
          },
        ],
        activeSession,
      });
      await AsyncStorage.setItem(
        ACTIVE_SESSION_KEY,
        JSON.stringify(activeSession),
      );

      await useWorkoutStore.getState().deleteSessionsForDay("2026-06-17");

      expect(useWorkoutStore.getState().sessions).toEqual([]);
      expect(useWorkoutStore.getState().activeSession).toBeNull();
      expect(await AsyncStorage.getItem(ACTIVE_SESSION_KEY)).toBeNull();
    });

    it("does not clear an active session from a different day", async () => {
      const activeSession = {
        id: "active-1",
        date: "2026-06-18T12:00:00.000Z",
        exercises: [{ name: "Push-Up", sets: [] }],
      };
      useWorkoutStore.setState({
        sessions: [
          { id: "1", date: "2026-06-17T08:00:00.000Z", exercises: [] },
        ],
        activeSession,
      });

      await useWorkoutStore.getState().deleteSessionsForDay("2026-06-17");

      expect(useWorkoutStore.getState().sessions).toEqual([]);
      expect(useWorkoutStore.getState().activeSession).toEqual(activeSession);
    });

    it("clears stale persisted active session when resetting today via delete", async () => {
      const staleActive = {
        id: "old-active",
        date: "2026-06-17T10:00:00.000Z",
        exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
      };
      useWorkoutStore.setState({
        sessions: [
          {
            id: "1",
            date: "2026-06-17T12:00:00.000Z",
            exercises: [{ name: "Bench Press (Barbell)", sets: [{ weight: 60, reps: 8 }] }],
          },
        ],
        activeSession: null,
        finishedForTodayDate: "2026-06-17T10:00:00.000Z",
      });
      await AsyncStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(staleActive));

      await useWorkoutStore.getState().deleteSessionsForDay("2026-06-17");

      expect(useWorkoutStore.getState().activeSession).toBeNull();
      expect(await AsyncStorage.getItem(ACTIVE_SESSION_KEY)).toBeNull();
    });

    it("starts a fresh session after deleting today's workout", async () => {
      const staleActive = {
        id: "old-active",
        date: "2026-06-17T10:00:00.000Z",
        exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
      };
      useWorkoutStore.setState({
        sessions: [
          {
            id: "1",
            date: "2026-06-17T12:00:00.000Z",
            exercises: [{ name: "Bench Press (Barbell)", sets: [{ weight: 60, reps: 8 }] }],
          },
        ],
        activeSession: null,
        finishedForTodayDate: "2026-06-17T10:00:00.000Z",
      });
      await AsyncStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(staleActive));

      await useWorkoutStore.getState().deleteSessionsForDay("2026-06-17");
      await useWorkoutStore.getState().startSession();

      const { activeSession } = useWorkoutStore.getState();
      expect(activeSession?.id).toBe("1700000000000");
      expect(activeSession?.exercises).toEqual([]);
      const stored = JSON.parse((await AsyncStorage.getItem(ACTIVE_SESSION_KEY))!);
      expect(stored.id).toBe("1700000000000");
      expect(stored.exercises).toEqual([]);
    });

    it("drops a stale active session when it was already saved to history", async () => {
      const completed = {
        id: "session-1",
        date: "2026-06-17T10:00:00.000Z",
        exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
      };
      await AsyncStorage.setItem("toned_sessions", JSON.stringify([completed]));
      await AsyncStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(completed));

      await useWorkoutStore.getState().loadSessions();
      await useWorkoutStore.getState().loadActiveSession();

      expect(useWorkoutStore.getState().activeSession).toBeNull();
      expect(await AsyncStorage.getItem(ACTIVE_SESSION_KEY)).toBeNull();
    });
  });

  describe("library", () => {
    it("adds canonical names without duplicates", async () => {
      await useWorkoutStore.getState().addToLibrary("RDL");
      await useWorkoutStore.getState().addToLibrary("Romanian Deadlift (RDL)");

      expect(useWorkoutStore.getState().libraryExercises).toEqual([
        { id: null, name: "Romanian Deadlift (RDL)" },
      ]);
    });

    it("loads and normalizes the library from storage", async () => {
      await AsyncStorage.setItem(
        "toned_library",
        JSON.stringify(["RDL", "Push-Up", "RDL"]),
      );

      await useWorkoutStore.getState().loadLibrary();

      expect(useWorkoutStore.getState().libraryExercises).toEqual([
        { id: null, name: "Romanian Deadlift (RDL)" },
        { id: null, name: "Push-Up" },
      ]);
    });

    it("loads { id, name } library rows from storage", async () => {
      await AsyncStorage.setItem(
        "toned_library",
        JSON.stringify([{ id: "0662", name: "push-up" }]),
      );

      await useWorkoutStore.getState().loadLibrary();

      expect(useWorkoutStore.getState().libraryExercises).toEqual([
        { id: "0662", name: "Push-Up" },
      ]);
    });

    it("removes exercises from the library", async () => {
      useWorkoutStore.setState({
        libraryExercises: libraryItemsFromNames([
          "Push-Up",
          "Romanian Deadlift (RDL)",
        ]),
      });

      await useWorkoutStore.getState().removeFromLibrary("RDL");

      expect(useWorkoutStore.getState().libraryExercises).toEqual([
        { id: null, name: "Push-Up" },
      ]);
    });
  });

  describe("custom exercises", () => {
    it("saves a custom exercise to storage and library", async () => {
      await useWorkoutStore.getState().addCustomExercise({
        name: "Nordic Curl",
        category: "Glutes & Legs",
        equipment: "Bodyweight",
        repLabel: "reps",
      });

      const state = useWorkoutStore.getState();
      expect(state.customExercises).toEqual([
        {
          id: null,
          name: "Nordic Curl",
          category: "Glutes & Legs",
          equipment: "Bodyweight",
          repLabel: "reps",
          notes: "",
        },
      ]);
      expect(state.libraryExercises).toEqual([
        { id: null, name: "Nordic Curl" },
      ]);

      const storedCustom = JSON.parse(
        (await AsyncStorage.getItem(CUSTOM_EXERCISES_KEY))!,
      );
      expect(storedCustom[0].name).toBe("Nordic Curl");
    });

    it("loads custom exercises and syncs the registry", async () => {
      await AsyncStorage.setItem(
        CUSTOM_EXERCISES_KEY,
        JSON.stringify([
          {
            name: "Landmine Press",
            category: "Upper Body",
            equipment: "Barbell",
            repLabel: "reps",
          },
        ]),
      );

      await useWorkoutStore.getState().loadCustomExercises();

      expect(useWorkoutStore.getState().customExercises).toHaveLength(1);
      expect(useWorkoutStore.getState().customExercises[0].id).toBeNull();
      expect(findExercise("Landmine Press")?.isCustom).toBe(true);
    });

    it("rejects duplicate custom exercise names", async () => {
      await expect(
        useWorkoutStore.getState().addCustomExercise({
          name: "Push-Up",
          category: "Upper Body",
          repLabel: "reps",
        }),
      ).rejects.toThrow("duplicate_or_invalid_name");
    });

    it("updates a custom exercise including notes", async () => {
      await useWorkoutStore.getState().addCustomExercise({
        name: "Nordic Curl",
        category: "Glutes & Legs",
        equipment: "Bodyweight",
        repLabel: "reps",
      });

      await useWorkoutStore.getState().updateCustomExercise("Nordic Curl", {
        name: "Nordic Curl",
        category: "Glutes & Legs",
        equipment: "Ankle strap",
        repLabel: "reps",
        notes: "Keep hips high.",
      });

      const custom = useWorkoutStore.getState().customExercises[0];
      expect(custom.equipment).toBe("Ankle strap");
      expect(custom.notes).toBe("Keep hips high.");
      expect(findExercise("Nordic Curl")?.steps).toEqual(["Keep hips high."]);
    });

    it("deletes a custom exercise from the library", async () => {
      await useWorkoutStore.getState().addCustomExercise({
        name: "Nordic Curl",
        category: "Glutes & Legs",
        equipment: "Bodyweight",
        repLabel: "reps",
      });

      await useWorkoutStore.getState().deleteCustomExercise("Nordic Curl");

      expect(useWorkoutStore.getState().customExercises).toEqual([]);
      expect(useWorkoutStore.getState().libraryExercises).toEqual([]);
      expect(findExercise("Nordic Curl")).toBeUndefined();
    });
  });

  describe("schedule", () => {
    it("loads schedule and sets scheduleLoaded", async () => {
      await AsyncStorage.setItem(
        "toned_schedule",
        JSON.stringify({
          Mon: {
            type: "gym",
            focus: "Upper Body",
            exercises: [{ name: "RDL" }],
          },
        }),
      );

      await useWorkoutStore.getState().loadSchedule();

      const { weeklySchedule, scheduleLoaded } = useWorkoutStore.getState();
      expect(scheduleLoaded).toBe(true);
      expect(weeklySchedule.Mon.focuses).toEqual(["Upper Body"]);
      expect(weeklySchedule.Mon.exercises[0].name).toBe(
        "Romanian Deadlift (RDL)",
      );
    });

    it("marks scheduleLoaded even when storage is empty", async () => {
      await useWorkoutStore.getState().loadSchedule();
      expect(useWorkoutStore.getState().scheduleLoaded).toBe(true);
    });

    it("saves a day schedule with canonical exercise names", async () => {
      await useWorkoutStore.getState().saveDaySchedule("Tue", {
        type: "gym",
        focuses: ["Glutes & Legs"],
        exercises: [{ name: "RDL" }],
      });

      expect(useWorkoutStore.getState().weeklySchedule.Tue).toEqual({
        type: "gym",
        focuses: ["Glutes & Legs"],
        exercises: [{ name: "Romanian Deadlift (RDL)" }],
      });

      const stored = JSON.parse((await AsyncStorage.getItem("toned_schedule"))!);
      expect(stored.Tue.exercises[0].name).toBe("Romanian Deadlift (RDL)");
    });

    it("drops gym days with no focuses when loading schedule", async () => {
      await AsyncStorage.setItem(
        "toned_schedule",
        JSON.stringify({
          Wed: {
            type: "gym",
            focuses: [],
            exercises: [],
          },
          Thu: {
            type: "rest",
            focuses: [],
            exercises: [],
          },
        }),
      );

      await useWorkoutStore.getState().loadSchedule();

      expect(useWorkoutStore.getState().weeklySchedule.Wed).toBeUndefined();
      expect(useWorkoutStore.getState().weeklySchedule.Thu).toEqual({
        type: "rest",
        focuses: [],
        exercises: [],
      });
    });

    it("clears a day from the schedule", async () => {
      await useWorkoutStore.getState().saveDaySchedule("Wed", {
        type: "gym",
        focuses: ["Upper Body"],
        exercises: [{ name: "Push-Up" }],
      });

      await useWorkoutStore.getState().clearDaySchedule("Wed");

      expect(useWorkoutStore.getState().weeklySchedule.Wed).toBeUndefined();
      const stored = JSON.parse((await AsyncStorage.getItem("toned_schedule"))!);
      expect(stored.Wed).toBeUndefined();
    });

    it("clears a day when saving gym schedule without focuses", async () => {
      await useWorkoutStore.getState().saveDaySchedule("Wed", {
        type: "gym",
        focuses: ["Upper Body"],
        exercises: [{ name: "Push-Up" }],
      });

      await useWorkoutStore.getState().saveDaySchedule("Wed", {
        type: "gym",
        focuses: [],
        exercises: [],
      });

      expect(useWorkoutStore.getState().weeklySchedule.Wed).toBeUndefined();
    });

    it("does not sync schedule to the API when signed out", async () => {
      await useWorkoutStore.getState().saveDaySchedule("Mon", {
        type: "gym",
        focuses: ["Upper Body"],
        exercises: [{ name: "Push-Up" }],
      });

      expect(apiUpsertDaySchedule).not.toHaveBeenCalled();
    });

    it("upserts a day to the API when signed in", async () => {
      useProfileStore.setState({ isSignedIn: true });

      await useWorkoutStore.getState().saveDaySchedule("Mon", {
        type: "gym",
        focuses: ["Upper Body"],
        exercises: [{ name: "Push-Up" }],
      });
      await flushPromises();

      expect(apiUpsertDaySchedule).toHaveBeenCalledWith("Mon", {
        type: "gym",
        focuses: ["Upper Body"],
        exercises: [{ id: null, name: "Push-Up" }],
      });
    });

    it("deletes a day from the API when signed in", async () => {
      useProfileStore.setState({ isSignedIn: true });
      await useWorkoutStore.getState().saveDaySchedule("Wed", {
        type: "rest",
        focuses: [],
        exercises: [],
      });
      jest.mocked(apiUpsertDaySchedule).mockClear();

      await useWorkoutStore.getState().clearDaySchedule("Wed");
      await flushPromises();

      expect(useWorkoutStore.getState().weeklySchedule.Wed).toBeUndefined();
      expect(apiClearDaySchedule).toHaveBeenCalledWith("Wed");
    });

    it("merges cloud days the device does not have and uploads the result", async () => {
      useProfileStore.setState({ isSignedIn: true });
      useWorkoutStore.setState({
        weeklySchedule: {
          Mon: {
            type: "gym",
            focuses: ["Upper Body"],
            exercises: [{ name: "Push-Up" }],
          },
        },
      });
      jest.mocked(apiGetSchedule).mockResolvedValue({
        schedule: {
          Fri: {
            type: "home",
            focuses: ["Core & Posture"],
            exercises: [{ id: "0042", name: "Plank" }],
          },
        },
        updated_at: "2026-08-18T00:00:00Z",
      });

      await useWorkoutStore.getState().pullCloudLibraryAndCustoms();
      await flushPromises();

      const { weeklySchedule } = useWorkoutStore.getState();
      expect(weeklySchedule.Mon.exercises[0].name).toBe("Push-Up");
      expect(weeklySchedule.Fri).toEqual({
        type: "home",
        focuses: ["Core & Posture"],
        exercises: [{ name: "Plank", id: "0042" }],
      });
      expect(apiReplaceSchedule).toHaveBeenCalledWith({
        schedule: {
          Mon: {
            type: "gym",
            focuses: ["Upper Body"],
            exercises: [{ id: null, name: "Push-Up" }],
          },
          Fri: {
            type: "home",
            focuses: ["Core & Posture"],
            exercises: [{ id: "0042", name: "Plank" }],
          },
        },
      });
    });

    it("applies a cloud schedule snapshot without uploading it again", async () => {
      await useWorkoutStore.getState().applyCloudSchedule({
        schedule: {
          Wed: {
            type: "home",
            focuses: ["Glutes & Legs"],
            exercises: [{ id: null, name: "Bodyweight Squat" }],
          },
        },
        updated_at: "2026-09-08T00:00:00Z",
      });

      expect(useWorkoutStore.getState().weeklySchedule.Wed).toEqual({
        type: "home",
        focuses: ["Glutes & Legs"],
        exercises: [{ name: "Bodyweight Squat" }],
      });
      expect(JSON.parse((await AsyncStorage.getItem("toned_schedule"))!)).toEqual({
        Wed: {
          type: "home",
          focuses: ["Glutes & Legs"],
          exercises: [{ name: "Bodyweight Squat" }],
        },
      });
      expect(apiReplaceSchedule).not.toHaveBeenCalled();
      expect(apiUpsertDaySchedule).not.toHaveBeenCalled();
    });
  });

  describe("resetAllData", () => {
    it("clears workouts, library, schedule, and storage keys", async () => {
      useWorkoutStore.setState({
        sessions: [{ id: "1", date: "2026-06-01", exercises: [] }],
        activeSession: {
          id: "active",
          date: "2026-06-17T10:00:00.000Z",
          exercises: [],
        },
        finishedForTodayDate: "2026-06-17T10:00:00.000Z",
        libraryExercises: libraryItemsFromNames(["Push-Up"]),
        customExercises: [
          {
            id: null,
            name: "Nordic Curl",
            category: "Glutes & Legs",
            equipment: "Bodyweight",
            repLabel: "reps",
          },
        ],
        weeklySchedule: {
          Mon: {
            type: "gym",
            focuses: ["Upper Body"],
            exercises: [{ name: "Push-Up" }],
          },
        },
      });
      await AsyncStorage.setItem("toned_sessions", "[]");
      await AsyncStorage.setItem(ACTIVE_SESSION_KEY, "{}");
      await AsyncStorage.setItem(FINISHED_FOR_TODAY_KEY, "x");
      await AsyncStorage.setItem("toned_library", "[]");
      await AsyncStorage.setItem(CUSTOM_EXERCISES_KEY, "[]");
      await AsyncStorage.setItem("toned_schedule", "{}");
      await AsyncStorage.setItem("toned_theme", "dark");

      await useWorkoutStore.getState().resetAllData();

      const state = useWorkoutStore.getState();
      expect(state.sessions).toEqual([]);
      expect(state.activeSession).toBeNull();
      expect(state.finishedForTodayDate).toBeNull();
      expect(state.libraryExercises).toEqual([]);
      expect(state.customExercises).toEqual([]);
      expect(state.weeklySchedule).toEqual({});
      expect(await AsyncStorage.getItem("toned_sessions")).toBeNull();
      expect(await AsyncStorage.getItem(ACTIVE_SESSION_KEY)).toBeNull();
      expect(await AsyncStorage.getItem(FINISHED_FOR_TODAY_KEY)).toBeNull();
      expect(await AsyncStorage.getItem("toned_library")).toBeNull();
      expect(await AsyncStorage.getItem(CUSTOM_EXERCISES_KEY)).toBeNull();
      expect(await AsyncStorage.getItem("toned_schedule")).toBeNull();
      expect(await AsyncStorage.getItem("toned_theme")).toBe("dark");
    });
  });

  describe("cloud workouts", () => {
    function cloudLog(
      id: string,
      date: string,
      name = "Push-Up",
    ): WorkoutLogRead {
      return {
        id,
        user_id: "user-1",
        client_id: id,
        date,
        elapsed_ms: 8_000,
        exercises: [{ name, sets: [{ weight: 0, reps: 10 }] }],
        created_at: date,
        updated_at: date,
      };
    }

    it("does not upload a finished session when signed out", async () => {
      useWorkoutStore.getState().startSession([
        { name: "Push-Up", sets: [{ weight: 0, reps: 12 }] },
      ]);

      await useWorkoutStore.getState().finishSession();
      await flushPromises();

      expect(apiCreateWorkout).not.toHaveBeenCalled();
    });

    it("uploads a finished session when signed in", async () => {
      useProfileStore.setState({ isSignedIn: true });
      useWorkoutStore.getState().startSession([
        { name: "Push-Up", sets: [{ weight: 0, reps: 12 }] },
      ]);

      await useWorkoutStore.getState().finishSession();
      await flushPromises();

      expect(apiCreateWorkout).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "1700000000000",
          client_id: "1700000000000",
          exercises: [
            { name: "Push-Up", sets: [{ weight: 0, reps: 12 }] },
          ],
        }),
      );
    });

    it("deletes a session from the API when signed in", async () => {
      useProfileStore.setState({ isSignedIn: true });
      useWorkoutStore.setState({
        sessions: [
          { id: "1", date: "2026-06-01", exercises: [] },
          { id: "2", date: "2026-06-02", exercises: [] },
        ],
      });

      await useWorkoutStore.getState().deleteSession("1");
      await flushPromises();

      expect(apiDeleteWorkout).toHaveBeenCalledWith("1");
    });

    it("deletes every session for a day from the API when signed in", async () => {
      useProfileStore.setState({ isSignedIn: true });
      useWorkoutStore.setState({
        sessions: [
          { id: "1", date: "2026-06-17T08:00:00.000Z", exercises: [] },
          { id: "2", date: "2026-06-17T18:00:00.000Z", exercises: [] },
          { id: "3", date: "2026-06-16T10:00:00.000Z", exercises: [] },
        ],
      });

      await useWorkoutStore.getState().deleteSessionsForDay("2026-06-17");
      await flushPromises();

      expect(apiDeleteWorkout).toHaveBeenCalledWith("1");
      expect(apiDeleteWorkout).toHaveBeenCalledWith("2");
      expect(apiDeleteWorkout).not.toHaveBeenCalledWith("3");
    });

    it("merges cloud workouts and uploads local-only sessions", async () => {
      useProfileStore.setState({ isSignedIn: true });
      useWorkoutStore.setState({
        sessions: [
          {
            id: "local-only",
            date: "2026-09-08T10:00:00.000Z",
            elapsedMs: 15_000,
            timerStatus: "stopped",
            exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
          },
        ],
      });
      jest.mocked(apiListAllWorkouts).mockResolvedValue([
        cloudLog("cloud-only", "2026-09-09T12:00:00.000Z", "Squat"),
      ]);

      await useWorkoutStore.getState().pullCloudWorkouts();
      await flushPromises();

      const { sessions } = useWorkoutStore.getState();
      expect(sessions.map((session) => session.id)).toEqual([
        "cloud-only",
        "local-only",
      ]);
      expect(sessions[0].elapsedMs).toBe(8_000);
      expect(apiCreateWorkout).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "local-only",
          client_id: "local-only",
          elapsed_ms: 15_000,
        }),
      );
    });

    it("does not pull workouts when signed out", async () => {
      await useWorkoutStore.getState().pullCloudWorkouts();
      expect(apiListAllWorkouts).not.toHaveBeenCalled();
    });
  });
});
