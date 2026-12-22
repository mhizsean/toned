import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DaySchedule, PlannedScheduleExercise, Session, WeeklySchedule, WorkoutSet } from '../types';
import {
  CustomExercise,
  CustomExerciseInput,
} from '../types/customExercise';
import type { LibraryItem } from '../types/library';
import {
  findExercise,
  isDuplicateExerciseName,
  migrateCustomExercises,
  normalizeCustomExerciseName,
  notesFromSteps,
  normalizeLibraryItems,
  resolveExerciseName,
  toLibraryItem,
  syncCustomExercises,
} from '../utils/exerciseCatalogue';
import {
  addLibraryItem as apiAddLibraryItem,
  removeLibraryItem as apiRemoveLibraryItem,
  getLibrary as apiGetLibrary,
} from '../api/library';
import {
  clearDaySchedule as apiClearDaySchedule,
  getSchedule as apiGetSchedule,
  replaceSchedule as apiReplaceSchedule,
  upsertDaySchedule as apiUpsertDaySchedule,
} from '../api/schedule';
import type { ApiDaySchedule, ScheduleResponse } from '../api/types/schedule';
import type { LibraryResponse } from '../api/types/library';
import type { ApiExercise } from '../api/types/exercise';
import type { SyncCustomExercise } from '../api/types/sync';
import type { WorkoutLogCreate, WorkoutLogRead } from '../api/types/workouts';
import { DAYS, getToday } from '../constants/planning';
import {
  createCustomExercise as apiCreateCustomExercise,
  deleteCustomExercise as apiDeleteCustomExercise,
  listCustomExercises as apiListCustomExercises,
  updateCustomExercise as apiUpdateCustomExercise,
} from '../api/exercises';
import {
  createWorkout as apiCreateWorkout,
  deleteWorkout as apiDeleteWorkout,
  listAllWorkouts as apiListAllWorkouts,
} from '../api/workouts';
import { useProfileStore } from './profileStore';
import { useBuddyStore } from './buddyStore';
import { migrateDaySchedule, isDayConfigured } from '../data/exerciseTypes';
import { isFinishedForToday, hasSessionsForDay } from '../utils/todayWorkout';
import { getCalendarDayKey } from '../utils/sessionHistory';
import {
  normalizeSessionTimer,
  withPausedTimer,
  withResumedTimer,
  withStoppedTimer,
} from '../utils/sessionTimer';
import {
  mergeLocalAndCloudSessions,
  sessionFromApi,
  sessionToCreate,
} from '../utils/workoutSync';

const ACTIVE_SESSION_KEY = 'toned_active_session';
const CUSTOM_EXERCISES_KEY = 'toned_custom_exercises';
const FINISHED_FOR_TODAY_KEY = 'toned_finished_for_today';

function toCanonicalName(name: string): string {
  return findExercise(name)?.name ?? resolveExerciseName(name);
}

function migrateSession(session: Session): Session {
  return normalizeSessionTimer({
    ...session,
    exercises: session.exercises.map((ex) => ({
      ...ex,
      name: toCanonicalName(ex.name),
    })),
  });
}

function migrateSessions(sessions: Session[]): Session[] {
  return sessions.map(migrateSession);
}

function migrateSchedule(schedule: WeeklySchedule): WeeklySchedule {
  const migrated: WeeklySchedule = {};
  for (const [day, daySchedule] of Object.entries(schedule)) {
    const normalized = migrateDaySchedule(
      daySchedule as Parameters<typeof migrateDaySchedule>[0],
    );
    normalized.exercises = daySchedule.exercises.map((ex) => ({
      ...ex,
      name: toCanonicalName(ex.name),
    }));
    if (isDayConfigured(normalized)) {
      migrated[day] = normalized;
    }
  }
  return migrated;
}

type WorkoutStore = {
  sessions: Session[];
  activeSession: Session | null;
  sessionSheetOpen: boolean;
  finishedForTodayDate: string | null;
  scheduleLoaded: boolean;
  startSession: (exercises?: { name: string; sets: WorkoutSet[] }[]) => Promise<void>;
  openSessionSheet: () => void;
  minimizeSessionSheet: () => void;
  addExercise: (name: string) => void;
  addSet: (exIndex: number, set: WorkoutSet) => void;
  removeSet: (exIndex: number, setIndex: number) => void;
  pauseSessionTimer: () => void;
  resumeSessionTimer: () => void;
  finishSession: () => Promise<void>;
  discardSession: () => void;
  clearActiveSession: () => void;
  loadSessions: () => void;
  loadActiveSession: () => void;
  loadFinishedForToday: () => void;
  deleteSessionsForDay: (dayKey: string) => Promise<void>;
  deleteSession: (id: string) => void;
  resetAllData: () => Promise<void>;
  libraryExercises: LibraryItem[];
  customExercises: CustomExercise[];
  addToLibrary: (name: string, id?: string | null) => Promise<void>;
  removeFromLibrary: (name: string) => Promise<void>;
  loadLibrary: () => void;
  loadCustomExercises: () => void;
  addCustomExercise: (input: CustomExerciseInput) => Promise<void>;
  updateCustomExercise: (
    currentName: string,
    input: CustomExerciseInput,
  ) => Promise<void>;
  deleteCustomExercise: (name: string) => Promise<void>;
  pullCloudLibraryAndCustoms: () => Promise<void>;
  pullCloudWorkouts: () => Promise<void>;
  getLocalSyncSlice: () => {
    workouts: WorkoutLogCreate[];
    schedule: Record<string, ApiDaySchedule>;
    library: LibraryItem[];
    custom_exercises: SyncCustomExercise[];
  };
  applySyncSlice: (slice: {
    workouts: WorkoutLogRead[];
    schedule: ScheduleResponse;
    library: LibraryResponse;
    custom_exercises: ApiExercise[];
  }) => Promise<void>;
  unionCloudSlice: (slice: {
    workouts: WorkoutLogRead[];
    schedule: ScheduleResponse;
    library: LibraryResponse;
    custom_exercises: ApiExercise[];
  }) => Promise<void>;
  weeklySchedule: WeeklySchedule;
  loadSchedule: () => void;
  applyCloudSchedule: (schedule: ScheduleResponse) => Promise<void>;
  saveDaySchedule: (day: string, schedule: DaySchedule) => Promise<void>;
  clearDaySchedule: (day: string) => Promise<void>;
};

const WORKOUT_DATA_KEYS = [
  'toned_sessions',
  ACTIVE_SESSION_KEY,
  FINISHED_FOR_TODAY_KEY,
  'toned_library',
  CUSTOM_EXERCISES_KEY,
  'toned_schedule',
];

async function persistActiveSession(session: Session | null) {
  try {
    if (session) {
      await AsyncStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
    } else {
      await AsyncStorage.removeItem(ACTIVE_SESSION_KEY);
    }
  } catch (e) {
    console.error('Failed to persist active session', e);
  }
}

async function persistSessions(sessions: Session[]) {
  await AsyncStorage.setItem('toned_sessions', JSON.stringify(sessions));
}

function reconcileFinishedForToday(
  sessions: Session[],
  finishedForTodayDate: string | null,
): string | null {
  if (!finishedForTodayDate) return null;
  if (!isFinishedForToday(finishedForTodayDate)) return null;

  const dayKey = getCalendarDayKey(finishedForTodayDate);
  if (hasSessionsForDay(sessions, dayKey)) return finishedForTodayDate;
  return null;
}

function reconcileActiveSession(
  activeSession: Session | null,
  sessions: Session[],
): Session | null {
  if (!activeSession) return null;
  if (sessions.some((session) => session.id === activeSession.id)) return null;
  return activeSession;
}

async function readPersistedActiveSession(): Promise<Session | null> {
  try {
    const data = await AsyncStorage.getItem(ACTIVE_SESSION_KEY);
    return data ? migrateSession(JSON.parse(data)) : null;
  } catch (e) {
    console.error('Failed to read active session', e);
    return null;
  }
}

function shouldClearActiveForDayReset(
  session: Session,
  dayKey: string,
  deletedIds: Set<string>,
  resetDayCompletely: boolean,
): boolean {
  if (resetDayCompletely) return true;
  if (deletedIds.has(session.id)) return true;
  return getCalendarDayKey(session.date) === dayKey;
}

async function clearFinishedForTodayState() {
  await AsyncStorage.removeItem(FINISHED_FOR_TODAY_KEY);
}

function isSignedIn(): boolean {
  return useProfileStore.getState().isSignedIn;
}

async function persistLibrary(items: LibraryItem[]) {
  await AsyncStorage.setItem('toned_library', JSON.stringify(items));
}

async function persistCustomExercises(items: CustomExercise[]) {
  await AsyncStorage.setItem(CUSTOM_EXERCISES_KEY, JSON.stringify(items));
}

async function persistSchedule(schedule: WeeklySchedule) {
  await AsyncStorage.setItem('toned_schedule', JSON.stringify(schedule));
}

function resolveScheduledExerciseId(
  name: string,
  existingId: string | null | undefined,
  library: LibraryItem[],
): string | null {
  if (existingId) return existingId;
  return library.find((item) => item.name === name)?.id ?? null;
}

function normalizeDayExercises(
  exercises: PlannedScheduleExercise[],
  library: LibraryItem[],
): PlannedScheduleExercise[] {
  return exercises.map((ex) => {
    const name = toCanonicalName(ex.name);
    const id = resolveScheduledExerciseId(name, ex.id, library);
    return id ? { name, id } : { name };
  });
}

function toApiDay(schedule: DaySchedule): ApiDaySchedule {
  return {
    type: schedule.type,
    focuses: schedule.focuses,
    exercises: schedule.exercises.map((ex) => ({
      id: ex.id ?? null,
      name: ex.name,
    })),
  };
}

function toApiSchedule(schedule: WeeklySchedule): Record<string, ApiDaySchedule> {
  const body: Record<string, ApiDaySchedule> = {};
  for (const day of DAYS) {
    const daySchedule = schedule[day];
    if (!daySchedule) continue;
    body[day] = toApiDay(daySchedule);
  }
  return body;
}

function fromApiSchedule(
  cloud: ScheduleResponse['schedule'],
): WeeklySchedule {
  const next: WeeklySchedule = {};
  for (const [day, payload] of Object.entries(cloud)) {
    if (!(DAYS as readonly string[]).includes(day)) continue;
    next[day] = {
      type: payload.type,
      focuses: payload.focuses as DaySchedule['focuses'],
      exercises: payload.exercises.map((ex) =>
        ex.id ? { name: ex.name, id: ex.id } : { name: ex.name },
      ),
    };
  }
  return migrateSchedule(next);
}

function mergeSchedules(
  local: WeeklySchedule,
  cloud: WeeklySchedule,
): WeeklySchedule {
  return migrateSchedule({ ...cloud, ...local });
}

function pushScheduleSnapshot(schedule: WeeklySchedule) {
  if (!isSignedIn()) return;
  void apiReplaceSchedule({ schedule: toApiSchedule(schedule) }).catch(() => {});
}

function pushDayUpsert(day: string, schedule: DaySchedule) {
  if (!isSignedIn()) return;
  void apiUpsertDaySchedule(day, toApiDay(schedule)).catch(() => {});
}

function pushDayClear(day: string) {
  if (!isSignedIn()) return;
  void apiClearDaySchedule(day).catch(() => {});
}

function pushFinishedWorkout(session: Session) {
  if (!isSignedIn()) return;
  void apiCreateWorkout(sessionToCreate(session)).catch(() => {});
}

function deleteCloudWorkouts(ids: string[]) {
  if (!isSignedIn() || ids.length === 0) return;
  for (const id of ids) {
    void apiDeleteWorkout(id).catch(() => {});
  }
}

function notesFromInput(notes?: string): string {
  return (notes ?? "").trim();
}

function toCustomApiBody(custom: CustomExercise) {
  const notes = notesFromInput(custom.notes);
  return {
    name: custom.name,
    category: custom.category,
    equipment: custom.equipment,
    rep_label: custom.repLabel,
    steps: notes ? [notes] : [],
  };
}

function renameExerciseInSchedule(
  schedule: WeeklySchedule,
  from: string,
  to: string,
): WeeklySchedule {
  const updated: WeeklySchedule = {};
  for (const [day, daySchedule] of Object.entries(schedule)) {
    updated[day] = {
      ...daySchedule,
      exercises: daySchedule.exercises.map((exercise) =>
        exercise.name === from ? { ...exercise, name: to } : exercise,
      ),
    };
  }
  return updated;
}

function renameExerciseInSession(
  session: Session | null,
  from: string,
  to: string,
): Session | null {
  if (!session) return session;
  if (from === to) return session;
  return {
    ...session,
    exercises: session.exercises.map((exercise) =>
      exercise.name === from ? { ...exercise, name: to } : exercise,
    ),
  };
}

export const useWorkoutStore = create<WorkoutStore>((set, get) => ({
  sessions: [],
  activeSession: null,
  sessionSheetOpen: false,
  finishedForTodayDate: null,
  scheduleLoaded: false,
  libraryExercises: [],
  customExercises: [],
  weeklySchedule: {},

  loadSessions: async () => {
    try {
      const [sessionsData, flagData] = await Promise.all([
        AsyncStorage.getItem('toned_sessions'),
        AsyncStorage.getItem(FINISHED_FOR_TODAY_KEY),
      ]);
      const sessions = sessionsData ? migrateSessions(JSON.parse(sessionsData)) : [];
      const flag =
        flagData && isFinishedForToday(flagData) ? flagData : null;
      const reconciled = reconcileFinishedForToday(sessions, flag);
      const previousActive = get().activeSession;
      const activeSession = reconcileActiveSession(previousActive, sessions);
      set({ sessions, finishedForTodayDate: reconciled, activeSession });
      if (flag && !reconciled) {
        await clearFinishedForTodayState();
      }
      if (previousActive !== activeSession) {
        await persistActiveSession(activeSession);
      }
    } catch (e) {
      console.error('Failed to load sessions', e);
    }
  },

  loadActiveSession: async () => {
    try {
      const { sessions, activeSession: current } = get();
      const data = await AsyncStorage.getItem(ACTIVE_SESSION_KEY);
      if (!data) return;

      const loaded = migrateSession(JSON.parse(data));
      const reconciled = reconcileActiveSession(loaded, sessions);

      if (current && reconciled && current.id !== reconciled.id) {
        return;
      }

      set({ activeSession: reconciled });
      if (!reconciled) {
        await persistActiveSession(null);
      }
    } catch (e) {
      console.error('Failed to load active session', e);
    }
  },

  loadFinishedForToday: async () => {
    try {
      const [sessionsData, flagData] = await Promise.all([
        AsyncStorage.getItem('toned_sessions'),
        AsyncStorage.getItem(FINISHED_FOR_TODAY_KEY),
      ]);
      const sessions = sessionsData
        ? migrateSessions(JSON.parse(sessionsData))
        : get().sessions;
      if (!flagData || !isFinishedForToday(flagData)) {
        set({ finishedForTodayDate: null });
        if (flagData) await clearFinishedForTodayState();
        return;
      }

      const reconciled = reconcileFinishedForToday(sessions, flagData);
      set({ finishedForTodayDate: reconciled });
      if (!reconciled) await clearFinishedForTodayState();
    } catch (e) {
      console.error('Failed to load finished-for-today state', e);
    }
  },

  startSession: async (exercises: { name: string; sets: WorkoutSet[] }[] = []) => {
    const now = new Date().toISOString();
    const hasExercises = exercises.length > 0;
    const session: Session = {
      id: Date.now().toString(),
      date: now,
      exercises: hasExercises
        ? exercises.map((ex) => ({ ...ex, name: toCanonicalName(ex.name) }))
        : [],
      startedAt: now,
      elapsedMs: 0,
      timerStatus: hasExercises ? "running" : "paused",
    };
    set({
      activeSession: session,
      sessionSheetOpen: true,
      finishedForTodayDate: null,
    });
    await persistActiveSession(session);
    await AsyncStorage.removeItem(FINISHED_FOR_TODAY_KEY).catch((e) => {
      console.error('Failed to clear finished-for-today state', e);
    });
    const focus = get().weeklySchedule[getToday()]?.focuses?.[0]?.trim();
    void useBuddyStore.getState().reportPresence('started', focus || undefined);
  },

  addExercise: (name) => {
    const { activeSession } = get();
    if (!activeSession) return;
    const canonical = toCanonicalName(name);
    const wasEmpty = activeSession.exercises.length === 0;
    let next: Session = {
      ...activeSession,
      exercises: [...activeSession.exercises, { name: canonical, sets: [] }],
    };
    if (wasEmpty && next.timerStatus !== "running") {
      next = withResumedTimer(next);
    }
    set({ activeSession: next });
    persistActiveSession(next);
  },

  addSet: (exIndex, workoutSet) => {
    const { activeSession } = get();
    if (!activeSession) return;
    const reps = Number.isFinite(workoutSet.reps) ? workoutSet.reps : NaN;
    const weight = Number.isFinite(workoutSet.weight) ? workoutSet.weight : NaN;
    if (!Number.isFinite(reps) || reps <= 0) return;
    if (!Number.isFinite(weight) || weight < 0) return;
    const exercises = activeSession.exercises.map((ex, i) =>
      i !== exIndex ? ex : { ...ex, sets: [...ex.sets, { weight, reps }] }
    );
    const next = {
      ...activeSession,
      exercises,
      lastLoggedAt: new Date().toISOString(),
    };
    set({ activeSession: next });
    persistActiveSession(next);
  },

  removeSet: (exIndex, setIndex) => {
    const { activeSession } = get();
    if (!activeSession) return;
    const exercises = activeSession.exercises.map((ex, i) =>
      i !== exIndex ? ex : { ...ex, sets: ex.sets.filter((_, si) => si !== setIndex) }
    );
    const next = { ...activeSession, exercises };
    set({ activeSession: next });
    persistActiveSession(next);
  },

  openSessionSheet: () => {
    if (!get().activeSession) return;
    set({ sessionSheetOpen: true });
  },

  minimizeSessionSheet: () => {
    set({ sessionSheetOpen: false });
  },

  pauseSessionTimer: () => {
    const { activeSession } = get();
    if (!activeSession) return;
    if (activeSession.timerStatus !== "running") return;
    const next = withPausedTimer(activeSession);
    set({ activeSession: next });
    persistActiveSession(next);
  },

  resumeSessionTimer: () => {
    const { activeSession } = get();
    if (!activeSession) return;
    if (activeSession.exercises.length === 0) return;
    if (activeSession.timerStatus === "running") return;
    if (activeSession.timerStatus === "stopped") return;
    const next = withResumedTimer(activeSession);
    set({ activeSession: next });
    persistActiveSession(next);
  },

  finishSession: async () => {
    const { activeSession, sessions } = get();
    if (!activeSession) return;

    const exercises = activeSession.exercises.filter((ex) => ex.sets.length > 0);
    if (exercises.length === 0) return;

    const stopped = withStoppedTimer({ ...activeSession, exercises });
    const updated = [stopped, ...sessions];
    const finishedForTodayDate = new Date().toISOString();
    set({
      sessions: updated,
      activeSession: null,
      sessionSheetOpen: false,
      finishedForTodayDate,
    });
    await persistSessions(updated);
    await persistActiveSession(null);
    await AsyncStorage.setItem(FINISHED_FOR_TODAY_KEY, finishedForTodayDate);
    void useBuddyStore.getState().reportPresence('finished');
    pushFinishedWorkout(stopped);
  },

  discardSession: () => {
    set({ activeSession: null, sessionSheetOpen: false });
    persistActiveSession(null);
    void useBuddyStore.getState().reportPresence('finished');
  },

  clearActiveSession: () => {
    set({ activeSession: null, sessionSheetOpen: false });
    persistActiveSession(null);
  },

  deleteSessionsForDay: async (dayKey: string) => {
    const { sessions, finishedForTodayDate, activeSession } = get();
    const sessionsForDay = sessions.filter(
      (session) => getCalendarDayKey(session.date) === dayKey,
    );
    const deletedIds = new Set(sessionsForDay.map((session) => session.id));
    const shouldClearFinishedForToday =
      finishedForTodayDate != null &&
      getCalendarDayKey(finishedForTodayDate) === dayKey;
    const resetDayCompletely = shouldClearFinishedForToday;
    const storedActive = await readPersistedActiveSession();
    const shouldWipeActive =
      resetDayCompletely ||
      [activeSession, storedActive].some(
        (session) =>
          session != null &&
          shouldClearActiveForDayReset(session, dayKey, deletedIds, false),
      );

    if (!sessionsForDay.length && !shouldClearFinishedForToday && !shouldWipeActive) {
      return;
    }

    const updated = sessions.filter(
      (session) => getCalendarDayKey(session.date) !== dayKey,
    );

    set({
      sessions: updated,
      ...(shouldClearFinishedForToday ? { finishedForTodayDate: null } : {}),
      ...(shouldWipeActive
        ? { activeSession: null, sessionSheetOpen: false }
        : {}),
    });

    if (shouldClearFinishedForToday) {
      await clearFinishedForTodayState();
    }
    if (shouldWipeActive) {
      await persistActiveSession(null);
    }

    if (sessionsForDay.length) {
      await persistSessions(updated);
      deleteCloudWorkouts(sessionsForDay.map((session) => session.id));
    }
  },

  deleteSession: async (id: string) => {
    const { sessions } = get();
    const updated = sessions.filter((s) => s.id !== id);
    set({ sessions: updated });
    await persistSessions(updated);
    deleteCloudWorkouts([id]);
  },

  resetAllData: async () => {
    syncCustomExercises([]);
    set({
      sessions: [],
      activeSession: null,
      sessionSheetOpen: false,
      finishedForTodayDate: null,
      libraryExercises: [],
      customExercises: [],
      weeklySchedule: {},
      scheduleLoaded: true,
    });
    try {
      await AsyncStorage.multiRemove(WORKOUT_DATA_KEYS);
    } catch (e) {
      console.error('Failed to reset workout data', e);
      throw e;
    }
  },

  loadLibrary: async () => {
  try {
    const data = await AsyncStorage.getItem('toned_library');
    if (data) {
      const libraryExercises = normalizeLibraryItems(JSON.parse(data));
      set({ libraryExercises });
    }
  } catch (e) {
    console.error('Failed to load library', e);
  }
},

addToLibrary: async (name, id) => {
  const { libraryExercises } = get();
  const item = toLibraryItem(name, id);
  if (libraryExercises.some((existing) => existing.name === item.name)) {
    const updated = libraryExercises.map((existing) =>
      existing.name === item.name && !existing.id && item.id
        ? { ...existing, id: item.id }
        : existing,
    );
    set({ libraryExercises: updated });
    await persistLibrary(updated);
    return;
  }
  const updated = [...libraryExercises, item];
  set({ libraryExercises: updated });
  await persistLibrary(updated);
  if (isSignedIn()) {
    void apiAddLibraryItem({ id: item.id, name: item.name }).catch(() => {});
  }
},

removeFromLibrary: async (name) => {
  const { libraryExercises } = get();
  const canonical = toCanonicalName(name);
  const removed = libraryExercises.find((ex) => ex.name === canonical);
  const updated = libraryExercises.filter((ex) => ex.name !== canonical);
  set({ libraryExercises: updated });
  await persistLibrary(updated);
  if (isSignedIn() && removed) {
    void apiRemoveLibraryItem({ id: removed.id, name: removed.name }).catch(() => {});
  }
},

loadCustomExercises: async () => {
  try {
    const data = await AsyncStorage.getItem(CUSTOM_EXERCISES_KEY);
    const customExercises = migrateCustomExercises(data ? JSON.parse(data) : []);
    syncCustomExercises(customExercises);
    set({ customExercises });
  } catch (e) {
    console.error('Failed to load custom exercises', e);
    syncCustomExercises([]);
    set({ customExercises: [] });
  }
},

addCustomExercise: async (input) => {
  const name = normalizeCustomExerciseName(input.name);
  if (!name || isDuplicateExerciseName(name)) {
    throw new Error('duplicate_or_invalid_name');
  }

  const custom: CustomExercise = {
    id: null,
    name,
    category: input.category,
    equipment: input.equipment?.trim() || 'Custom',
    repLabel: input.repLabel,
    notes: notesFromInput(input.notes),
  };

  const { customExercises, libraryExercises } = get();
  const updatedCustom = [
    ...customExercises.filter((exercise) => exercise.name !== name),
    custom,
  ];
  const alreadySaved = libraryExercises.some((item) => item.name === name);
  const updatedLibrary = alreadySaved
    ? libraryExercises
    : [...libraryExercises, { id: custom.id, name }];

  syncCustomExercises(updatedCustom);
  set({
    customExercises: updatedCustom,
    libraryExercises: updatedLibrary,
  });

  await persistCustomExercises(updatedCustom);
  await persistLibrary(updatedLibrary);

  if (isSignedIn()) {
    void (async () => {
      try {
        const created = await apiCreateCustomExercise(toCustomApiBody(custom));
        const withId = updatedCustom.map((c) =>
          c.name === custom.name ? { ...c, id: created.id } : c,
        );
        const libWithId = updatedLibrary.map((item) =>
          item.name === custom.name ? { ...item, id: created.id } : item,
        );
        syncCustomExercises(withId);
        set({ customExercises: withId, libraryExercises: libWithId });
        await persistCustomExercises(withId);
        await persistLibrary(libWithId);
      } catch {
        // API sync failed; local state is source of truth
      }
    })();
  }
},

updateCustomExercise: async (currentName, input) => {
  const { customExercises, libraryExercises, weeklySchedule, activeSession } =
    get();
  const existing = customExercises.find(
    (exercise) => exercise.name === currentName,
  );
  if (!existing) {
    throw new Error('custom_exercise_not_found');
  }

  const name = normalizeCustomExerciseName(input.name);
  if (!name || isDuplicateExerciseName(name, existing.name)) {
    throw new Error('duplicate_or_invalid_name');
  }

  const updated: CustomExercise = {
    ...existing,
    name,
    category: input.category,
    equipment: input.equipment?.trim() || 'Custom',
    repLabel: input.repLabel,
    notes: notesFromInput(input.notes),
  };

  const updatedCustom = customExercises.map((exercise) =>
    exercise.name === existing.name ? updated : exercise,
  );
  const updatedLibrary = libraryExercises.map((item) =>
    item.name === existing.name ? { ...item, name } : item,
  );
  const renamedSchedule =
    name === existing.name
      ? weeklySchedule
      : renameExerciseInSchedule(weeklySchedule, existing.name, name);
  const renamedSession =
    name === existing.name
      ? activeSession
      : renameExerciseInSession(activeSession, existing.name, name);

  syncCustomExercises(updatedCustom);
  set({
    customExercises: updatedCustom,
    libraryExercises: updatedLibrary,
    weeklySchedule: renamedSchedule,
    activeSession: renamedSession,
  });

  await persistCustomExercises(updatedCustom);
  await persistLibrary(updatedLibrary);
  if (name !== existing.name) {
    try {
      await persistSchedule(renamedSchedule);
      pushScheduleSnapshot(renamedSchedule);
    } catch (e) {
      console.error('Failed to persist schedule after custom rename', e);
    }
    if (renamedSession !== activeSession) {
      await persistActiveSession(renamedSession);
    }
  }

  if (isSignedIn() && updated.id) {
    void apiUpdateCustomExercise(updated.id, toCustomApiBody(updated)).catch(
      () => {},
    );
  }
},

deleteCustomExercise: async (name) => {
  const canonical = toCanonicalName(name);
  const { customExercises, libraryExercises } = get();
  const existing = customExercises.find(
    (exercise) => exercise.name === canonical,
  );
  if (!existing) {
    await get().removeFromLibrary(canonical);
    return;
  }

  const updatedCustom = customExercises.filter(
    (exercise) => exercise.name !== existing.name,
  );
  const updatedLibrary = libraryExercises.filter(
    (item) => item.name !== existing.name,
  );

  syncCustomExercises(updatedCustom);
  set({
    customExercises: updatedCustom,
    libraryExercises: updatedLibrary,
  });

  await persistCustomExercises(updatedCustom);
  await persistLibrary(updatedLibrary);

  if (isSignedIn() && existing.id) {
    void apiDeleteCustomExercise(existing.id).catch(() => {});
  }
},


pullCloudLibraryAndCustoms: async () => {
  if (!isSignedIn()) return;
  try {
    const [cloudLib, cloudCustoms, cloudSchedule] = await Promise.all([
      apiGetLibrary().catch(() => null),
      apiListCustomExercises().catch(() => [] as import('../api/types/exercise').ApiExercise[]),
      apiGetSchedule().catch(() => null),
    ]);

    // Merge custom exercises: cloud wins for duplicates (has server id)
    const { customExercises: localCustoms, libraryExercises: localLib } = get();
    const mergedCustomsMap = new Map<string, CustomExercise>();
    for (const c of localCustoms) {
      mergedCustomsMap.set(c.name, c);
    }
    for (const apiEx of cloudCustoms) {
      mergedCustomsMap.set(apiEx.name, {
        id: apiEx.id,
        name: apiEx.name,
        category: apiEx.category as CustomExercise['category'],
        equipment: apiEx.equipment || 'Custom',
        repLabel: (apiEx.rep_label as CustomExercise['repLabel']) || 'reps',
        notes: notesFromSteps(apiEx.steps),
      });
    }
    const mergedCustoms = Array.from(mergedCustomsMap.values());

    // Merge library: union of local + cloud by name
    const mergedLibMap = new Map<string, LibraryItem>();
    for (const item of localLib) {
      mergedLibMap.set(item.name, item);
    }
    if (cloudLib) {
      for (const item of cloudLib.items) {
        const existing = mergedLibMap.get(item.name);
        if (!existing || (!existing.id && item.id)) {
          mergedLibMap.set(item.name, item);
        }
      }
    }
    const mergedLib = Array.from(mergedLibMap.values());

    const mergedSchedule = cloudSchedule
      ? mergeSchedules(get().weeklySchedule, fromApiSchedule(cloudSchedule.schedule))
      : get().weeklySchedule;

    syncCustomExercises(mergedCustoms);
    set({
      customExercises: mergedCustoms,
      libraryExercises: mergedLib,
      weeklySchedule: mergedSchedule,
    });
    await persistCustomExercises(mergedCustoms);
    await persistLibrary(mergedLib);
    await persistSchedule(mergedSchedule);
    if (cloudSchedule) {
      pushScheduleSnapshot(mergedSchedule);
    }
  } catch {
    // Cloud pull failed; keep local state
  }
},

pullCloudWorkouts: async () => {
  if (!isSignedIn()) return;
  try {
    const cloudLogs = await apiListAllWorkouts();
    const cloudSessions = migrateSessions(cloudLogs.map(sessionFromApi));
    const { merged, toUpload } = mergeLocalAndCloudSessions(
      get().sessions,
      cloudSessions,
    );
    set({ sessions: merged });
    await persistSessions(merged);
    await Promise.allSettled(
      toUpload.map((session) => apiCreateWorkout(sessionToCreate(session))),
    );
  } catch {
    // Cloud pull failed; keep local sessions
  }
},

getLocalSyncSlice: () => {
  const { sessions, weeklySchedule, libraryExercises, customExercises } = get();
  return {
    workouts: sessions.map(sessionToCreate),
    schedule: toApiSchedule(weeklySchedule),
    library: libraryExercises,
    custom_exercises: customExercises.map((custom) => ({
      id: custom.id,
      ...toCustomApiBody(custom),
    })),
  };
},

applySyncSlice: async ({ workouts, schedule, library, custom_exercises }) => {
  const sessions = migrateSessions(workouts.map(sessionFromApi));
  const mergedCustoms = custom_exercises.map((apiEx) => ({
    id: apiEx.id,
    name: apiEx.name,
    category: apiEx.category as CustomExercise['category'],
    equipment: apiEx.equipment || 'Custom',
    repLabel: (apiEx.rep_label as CustomExercise['repLabel']) || 'reps',
    notes: notesFromSteps(apiEx.steps),
  }));
  const libraryExercises = normalizeLibraryItems(library.items);
  const weeklySchedule = fromApiSchedule(schedule.schedule);

  syncCustomExercises(mergedCustoms);
  set({
    sessions,
    customExercises: mergedCustoms,
    libraryExercises,
    weeklySchedule,
  });
  await persistSessions(sessions);
  await persistCustomExercises(mergedCustoms);
  await persistLibrary(libraryExercises);
  await persistSchedule(weeklySchedule);
},

unionCloudSlice: async ({ workouts, schedule, library, custom_exercises }) => {
  const cloudSessions = migrateSessions(workouts.map(sessionFromApi));
  const { merged: sessions } = mergeLocalAndCloudSessions(
    get().sessions,
    cloudSessions,
  );

  const { customExercises: localCustoms, libraryExercises: localLib } = get();
  const mergedCustomsMap = new Map<string, CustomExercise>();
  for (const custom of localCustoms) {
    mergedCustomsMap.set(custom.name, custom);
  }
  for (const apiEx of custom_exercises) {
    mergedCustomsMap.set(apiEx.name, {
      id: apiEx.id,
      name: apiEx.name,
      category: apiEx.category as CustomExercise['category'],
      equipment: apiEx.equipment || 'Custom',
      repLabel: (apiEx.rep_label as CustomExercise['repLabel']) || 'reps',
      notes: notesFromSteps(apiEx.steps),
    });
  }
  const mergedCustoms = Array.from(mergedCustomsMap.values());

  const mergedLibMap = new Map<string, LibraryItem>();
  for (const item of localLib) {
    mergedLibMap.set(item.name, item);
  }
  for (const item of library.items) {
    const existing = mergedLibMap.get(item.name);
    if (!existing || (!existing.id && item.id)) {
      mergedLibMap.set(item.name, item);
    }
  }
  const libraryExercises = Array.from(mergedLibMap.values());
  const weeklySchedule = mergeSchedules(
    get().weeklySchedule,
    fromApiSchedule(schedule.schedule),
  );

  syncCustomExercises(mergedCustoms);
  set({
    sessions,
    customExercises: mergedCustoms,
    libraryExercises,
    weeklySchedule,
  });
  await persistSessions(sessions);
  await persistCustomExercises(mergedCustoms);
  await persistLibrary(libraryExercises);
  await persistSchedule(weeklySchedule);
},

loadSchedule: async () => {
  try {
    const data = await AsyncStorage.getItem('toned_schedule');
    if (data) set({ weeklySchedule: migrateSchedule(JSON.parse(data)) });
  } catch (e) {
    console.error('Failed to load schedule', e);
  } finally {
    set({ scheduleLoaded: true });
  }
},

applyCloudSchedule: async (schedule) => {
  const weeklySchedule = fromApiSchedule(schedule.schedule);
  set({ weeklySchedule, scheduleLoaded: true });
  await persistSchedule(weeklySchedule);
},

saveDaySchedule: async (day, schedule) => {
  const { weeklySchedule, libraryExercises } = get();
  const normalized: DaySchedule = {
    ...schedule,
    exercises: normalizeDayExercises(schedule.exercises, libraryExercises),
  };
  if (!isDayConfigured(normalized)) {
    await get().clearDaySchedule(day);
    return;
  }
  const updated = { ...weeklySchedule, [day]: normalized };
  set({ weeklySchedule: updated });
  try {
    await persistSchedule(updated);
    pushDayUpsert(day, normalized);
  } catch (e) {
    console.error('Failed to save schedule', e);
    throw e;
  }
},

clearDaySchedule: async (day) => {
  const { weeklySchedule } = get();
  if (!weeklySchedule[day]) return;
  const { [day]: _removed, ...updated } = weeklySchedule;
  set({ weeklySchedule: updated });
  try {
    await persistSchedule(updated);
    pushDayClear(day);
  } catch (e) {
    console.error('Failed to clear day schedule', e);
    throw e;
  }
},
}));