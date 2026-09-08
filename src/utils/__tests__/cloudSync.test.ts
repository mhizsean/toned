import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fullSync, mergeSync, pullSync, pushSync } from "../../api/sync";
import type { SyncPullResponse } from "../../api/types/sync";
import {
  SYNC_ENABLED_KEY,
  SYNC_MERGED_USER_KEY,
  SYNC_SKIP_LOCAL_UPLOAD_KEY,
} from "../../constants/sync";
import { EMPTY_PROFILE } from "../../types/profile";
import { useProfileStore } from "../../store/profileStore";
import { useSessionTemplateStore } from "../../store/sessionTemplateStore";
import { useWorkoutStore } from "../../store/workoutStore";
import {
  buildLocalSyncSnapshot,
  hasLocalSyncPayload,
  omitEmptyReplacements,
  syncSignedInCloudData,
} from "../cloudSync";

jest.mock("../../api/sync", () => ({
  pushSync: jest.fn(async () => ({})),
  pullSync: jest.fn(),
  fullSync: jest.fn(),
  mergeSync: jest.fn(),
}));

jest.mock("../../api/templates", () => ({
  listTemplates: jest.fn(async () => ({ items: [], total: 0 })),
  createTemplate: jest.fn(),
  deleteTemplate: jest.fn(),
  saveTemplateCopy: jest.fn(),
  updateTemplate: jest.fn(),
}));

function pullBody(
  overrides: Partial<SyncPullResponse> = {},
): SyncPullResponse {
  return {
    workouts: [],
    schedule: { schedule: {}, updated_at: null },
    library: { items: [], updated_at: null },
    preferences: {
      weight_unit: "kg",
      buddy_nudge_limit: 3,
      notify_buddy_completed: true,
      notify_buddy_started: false,
      notify_buddy_nudge: true,
      notify_buddy_eod: true,
      notify_buddy_reacted: false,
      notifications_enabled: true,
      signup_nudge_last_shown_at: null,
      signup_nudge_dismissed_at: null,
      updated_at: null,
    },
    custom_exercises: [],
    templates: [],
    server_time: "2026-09-08T12:00:00.000Z",
    ...overrides,
  };
}

describe("cloudSync", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    useWorkoutStore.setState({
      sessions: [],
      libraryExercises: [],
      customExercises: [],
      weeklySchedule: {},
    });
    useSessionTemplateStore.setState({
      catalogue: [{ id: "core-activation" } as never],
      overrides: {},
      cloudIds: {},
      loaded: true,
    });
    useProfileStore.setState({
      profile: { ...EMPTY_PROFILE, id: "user-1", email: "you@example.com" },
      isSignedIn: true,
      loaded: true,
    });
    jest.mocked(mergeSync).mockResolvedValue({
      ...pullBody(),
      strategy: "prefer_local",
      notes: [],
    });
    jest.mocked(fullSync).mockResolvedValue(pullBody());
    jest.mocked(pullSync).mockResolvedValue(pullBody());
  });

  it("omits empty schedule and library so a full sync cannot wipe cloud", () => {
    expect(
      omitEmptyReplacements({
        workouts: [],
        schedule: {},
        library: [],
        custom_exercises: [],
        templates: [],
      }),
    ).toEqual({
      workouts: [],
      custom_exercises: [],
      templates: [],
      preferences: undefined,
    });
  });

  it("detects a local payload worth pushing", async () => {
    expect(hasLocalSyncPayload({ workouts: [] })).toBe(false);
    useWorkoutStore.setState({
      sessions: [
        {
          id: "local-1",
          date: "2026-09-08T10:00:00.000Z",
          exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 10 }] }],
        },
      ],
    });
    const snapshot = await buildLocalSyncSnapshot();
    expect(hasLocalSyncPayload(snapshot)).toBe(true);
    expect(snapshot.workouts?.[0]?.id).toBe("local-1");
  });

  it("pulls on first silent open when there is nothing local to merge", async () => {
    await syncSignedInCloudData();

    expect(mergeSync).not.toHaveBeenCalled();
    expect(pullSync).toHaveBeenCalled();
    expect(await AsyncStorage.getItem(SYNC_MERGED_USER_KEY)).toBe("user-1");
  });

  it("asks after sign-in and merges when the user adds local data", async () => {
    useWorkoutStore.setState({
      sessions: [
        {
          id: "local-1",
          date: "2026-09-08T10:00:00.000Z",
          exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 10 }] }],
        },
      ],
    });

    await syncSignedInCloudData("after-auth", async () => true);

    expect(mergeSync).toHaveBeenCalledWith(
      expect.objectContaining({ strategy: "prefer_local" }),
    );
    expect(pullSync).not.toHaveBeenCalled();
    expect(await AsyncStorage.getItem(SYNC_MERGED_USER_KEY)).toBe("user-1");
    expect(await AsyncStorage.getItem(SYNC_SKIP_LOCAL_UPLOAD_KEY)).toBeNull();
  });

  it("keeps guest data on the device when the user declines the merge", async () => {
    useWorkoutStore.setState({
      sessions: [
        {
          id: "local-1",
          date: "2026-09-08T10:00:00.000Z",
          elapsedMs: 15_000,
          timerStatus: "stopped",
          exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 10 }] }],
        },
      ],
    });
    jest.mocked(pullSync).mockResolvedValue(
      pullBody({
        workouts: [
          {
            id: "cloud-1",
            user_id: "user-1",
            client_id: "cloud-1",
            date: "2026-09-09T12:00:00.000Z",
            elapsed_ms: 8_000,
            exercises: [{ name: "Squat", sets: [{ weight: 80, reps: 5 }] }],
            created_at: "2026-09-09T12:00:00.000Z",
            updated_at: "2026-09-09T12:00:00.000Z",
          },
        ],
      }),
    );

    await syncSignedInCloudData("after-auth", async () => false);

    expect(mergeSync).not.toHaveBeenCalled();
    expect(pullSync).toHaveBeenCalled();
    expect(useWorkoutStore.getState().sessions.map((session) => session.id)).toEqual(
      ["cloud-1", "local-1"],
    );
    expect(await AsyncStorage.getItem(SYNC_SKIP_LOCAL_UPLOAD_KEY)).toBe(
      "user-1",
    );
  });

  it("does not auto-merge guest data on app restore before the user chooses", async () => {
    useWorkoutStore.setState({
      sessions: [
        {
          id: "local-1",
          date: "2026-09-08T10:00:00.000Z",
          exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 10 }] }],
        },
      ],
    });

    await syncSignedInCloudData();

    expect(mergeSync).not.toHaveBeenCalled();
    expect(fullSync).not.toHaveBeenCalled();
    expect(pullSync).toHaveBeenCalled();
    expect(await AsyncStorage.getItem(SYNC_MERGED_USER_KEY)).toBeNull();
  });

  it("full-syncs on later opens when the device has local data", async () => {
    await AsyncStorage.setItem(SYNC_MERGED_USER_KEY, "user-1");
    useWorkoutStore.setState({
      sessions: [
        {
          id: "local-1",
          date: "2026-09-08T10:00:00.000Z",
          exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 10 }] }],
        },
      ],
    });

    await syncSignedInCloudData();

    expect(mergeSync).not.toHaveBeenCalled();
    expect(fullSync).toHaveBeenCalled();
    expect(pullSync).not.toHaveBeenCalled();
  });

  it("does not upload local data on later opens after a declined merge", async () => {
    await AsyncStorage.setItem(SYNC_MERGED_USER_KEY, "user-1");
    await AsyncStorage.setItem(SYNC_SKIP_LOCAL_UPLOAD_KEY, "user-1");
    useWorkoutStore.setState({
      sessions: [
        {
          id: "local-1",
          date: "2026-09-08T10:00:00.000Z",
          exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 10 }] }],
        },
      ],
    });

    await syncSignedInCloudData();

    expect(fullSync).not.toHaveBeenCalled();
    expect(mergeSync).not.toHaveBeenCalled();
    expect(pullSync).toHaveBeenCalled();
  });

  it("pulls when later opens have nothing local to upload", async () => {
    await AsyncStorage.setItem(SYNC_MERGED_USER_KEY, "user-1");

    await syncSignedInCloudData();

    expect(pullSync).toHaveBeenCalled();
    expect(fullSync).not.toHaveBeenCalled();
    expect(mergeSync).not.toHaveBeenCalled();
  });

  it("pushes then pulls when sync is turned back on", async () => {
    await AsyncStorage.setItem(SYNC_SKIP_LOCAL_UPLOAD_KEY, "user-1");
    await syncSignedInCloudData("push-pull");

    expect(pushSync).toHaveBeenCalled();
    expect(pullSync).toHaveBeenCalled();
    expect(mergeSync).not.toHaveBeenCalled();
    expect(await AsyncStorage.getItem(SYNC_SKIP_LOCAL_UPLOAD_KEY)).toBeNull();
  });

  it("does not call sync APIs when signed out", async () => {
    useProfileStore.setState({ isSignedIn: false, profile: null });

    await syncSignedInCloudData();

    expect(mergeSync).not.toHaveBeenCalled();
    expect(fullSync).not.toHaveBeenCalled();
    expect(pullSync).not.toHaveBeenCalled();
  });

  it("does not call sync APIs when sync is paused", async () => {
    await AsyncStorage.setItem(SYNC_ENABLED_KEY, "false");

    await syncSignedInCloudData();

    expect(mergeSync).not.toHaveBeenCalled();
  });

  it("applies pulled workouts into the store", async () => {
    jest.mocked(pullSync).mockResolvedValue(
      pullBody({
        workouts: [
          {
            id: "cloud-1",
            user_id: "user-1",
            client_id: "cloud-1",
            date: "2026-09-09T12:00:00.000Z",
            elapsed_ms: 8_000,
            exercises: [{ name: "Squat", sets: [{ weight: 80, reps: 5 }] }],
            created_at: "2026-09-09T12:00:00.000Z",
            updated_at: "2026-09-09T12:00:00.000Z",
          },
        ],
      }),
    );

    await syncSignedInCloudData();

    expect(useWorkoutStore.getState().sessions[0]?.id).toBe("cloud-1");
    expect(useWorkoutStore.getState().sessions[0]?.elapsedMs).toBe(8_000);
  });
});
