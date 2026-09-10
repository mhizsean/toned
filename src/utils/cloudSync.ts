import AsyncStorage from "@react-native-async-storage/async-storage";
import { fullSync, mergeSync, pullSync, pushSync } from "../api/sync";
import type { SyncPullResponse, SyncPushRequest } from "../api/types/sync";
import {
  SYNC_ENABLED_KEY,
  SYNC_MERGED_USER_KEY,
  SYNC_SKIP_LOCAL_UPLOAD_KEY,
} from "../constants/sync";
import {
  getNotificationPrefs,
  getNotificationsMaster,
} from "../notifications/preferences";
import { useProfileStore } from "../store/profileStore";
import { useSessionTemplateStore } from "../store/sessionTemplateStore";
import { useWorkoutStore } from "../store/workoutStore";
import { confirmSyncLocalData } from "./alerts";
import { loadSignupNudgeState } from "./signupNudge";

export type SyncCloudMode = "auto" | "push-pull" | "after-auth";

export async function isSyncEnabled(): Promise<boolean> {
  const value = await AsyncStorage.getItem(SYNC_ENABLED_KEY);
  return value !== "false";
}

export async function buildLocalSyncSnapshot(): Promise<SyncPushRequest> {
  const workout = useWorkoutStore.getState().getLocalSyncSlice();
  const templates = useSessionTemplateStore.getState().getLocalSyncTemplates();
  const profile = useProfileStore.getState().profile;
  const notif = await getNotificationPrefs();
  const master = await getNotificationsMaster();
  const signupNudge = await loadSignupNudgeState();

  return {
    workouts: workout.workouts,
    schedule: workout.schedule,
    library: workout.library,
    custom_exercises: workout.custom_exercises,
    templates,
    preferences: {
      weight_unit: profile?.weightUnit === "lbs" ? "lb" : "kg",
      notify_buddy_completed: notif.buddyCompleted,
      notify_buddy_started: notif.buddyStarted,
      notify_buddy_nudge: notif.buddyNudge,
      notify_buddy_eod: notif.endOfDay,
      notify_buddy_reacted: notif.buddyReacted,
      notifications_enabled: master,
      ...(signupNudge.lastShownAt
        ? { signup_nudge_last_shown_at: signupNudge.lastShownAt }
        : {}),
      ...(signupNudge.dismissedAt
        ? { signup_nudge_dismissed_at: signupNudge.dismissedAt }
        : {}),
    },
  };
}

/** Omit empty schedule/library so a full/push snapshot cannot wipe cloud data. */
export function omitEmptyReplacements(snapshot: SyncPushRequest): SyncPushRequest {
  const next: SyncPushRequest = {
    workouts: snapshot.workouts ?? [],
    custom_exercises: snapshot.custom_exercises ?? [],
    templates: snapshot.templates ?? [],
    preferences: snapshot.preferences,
  };
  if (snapshot.schedule && Object.keys(snapshot.schedule).length > 0) {
    next.schedule = snapshot.schedule;
  }
  if (snapshot.library && snapshot.library.length > 0) {
    next.library = snapshot.library;
  }
  return next;
}

export function hasLocalSyncPayload(snapshot: SyncPushRequest): boolean {
  return (
    (snapshot.workouts?.length ?? 0) > 0 ||
    Object.keys(snapshot.schedule ?? {}).length > 0 ||
    (snapshot.library?.length ?? 0) > 0 ||
    (snapshot.custom_exercises?.length ?? 0) > 0 ||
    (snapshot.templates?.length ?? 0) > 0
  );
}

export async function applySyncPull(result: SyncPullResponse): Promise<void> {
  await useWorkoutStore.getState().applySyncSlice({
    workouts: result.workouts,
    schedule: result.schedule,
    library: result.library,
    custom_exercises: result.custom_exercises,
  });
  useSessionTemplateStore.getState().applySyncedTemplates(result.templates);
  if (!useSessionTemplateStore.getState().catalogue.length) {
    await useSessionTemplateStore.getState().loadTemplates();
  }
  await useProfileStore.getState().applySyncedPreferences(result.preferences);
}

/** Download cloud data without uploading guest-only workouts/library. */
export async function ingestCloudKeepLocal(
  result: SyncPullResponse,
): Promise<void> {
  await useWorkoutStore.getState().unionCloudSlice({
    workouts: result.workouts,
    schedule: result.schedule,
    library: result.library,
    custom_exercises: result.custom_exercises,
  });
  useSessionTemplateStore.getState().applySyncedTemplatesKeepLocal(
    result.templates,
  );
  if (!useSessionTemplateStore.getState().catalogue.length) {
    await useSessionTemplateStore.getState().loadTemplates();
  }
  await useProfileStore.getState().applySyncedPreferences(result.preferences);
}

export async function pushLocalCloudSnapshot(): Promise<void> {
  if (!useProfileStore.getState().isSignedIn) return;
  if (!(await isSyncEnabled())) return;
  const snapshot = omitEmptyReplacements(await buildLocalSyncSnapshot());
  await pushSync(snapshot);
}

async function markMerged(userId: string) {
  if (!userId) return;
  await AsyncStorage.setItem(SYNC_MERGED_USER_KEY, userId);
}

async function setSkipLocalUpload(userId: string, skip: boolean) {
  if (!userId) return;
  if (skip) {
    await AsyncStorage.setItem(SYNC_SKIP_LOCAL_UPLOAD_KEY, userId);
    return;
  }
  await AsyncStorage.removeItem(SYNC_SKIP_LOCAL_UPLOAD_KEY);
}

/**
 * First login/signup with local guest data → ask before merge.
 * Later opens → full (push then pull) when the device has data, otherwise pull.
 * Turning sync back on → push then pull.
 */
export async function syncSignedInCloudData(
  mode: SyncCloudMode = "auto",
  prompt: () => Promise<boolean> = confirmSyncLocalData,
): Promise<void> {
  if (!useProfileStore.getState().isSignedIn) return;
  if (!(await isSyncEnabled())) return;

  const userId = useProfileStore.getState().profile?.id ?? "";
  const snapshot = await buildLocalSyncSnapshot();
  const mergedUser = await AsyncStorage.getItem(SYNC_MERGED_USER_KEY);
  const skipUser = await AsyncStorage.getItem(SYNC_SKIP_LOCAL_UPLOAD_KEY);
  const needsGuestChoice =
    Boolean(userId) &&
    mergedUser !== userId &&
    hasLocalSyncPayload(snapshot);

  if (mode === "push-pull") {
    await setSkipLocalUpload(userId, false);
    await pushSync(omitEmptyReplacements(snapshot));
    const pulled = await pullSync();
    await applySyncPull(pulled);
    await markMerged(userId);
    return;
  }

  if (mode === "after-auth" && needsGuestChoice) {
    const upload = await prompt();
    if (upload) {
      const merged = await mergeSync({
        local: snapshot,
        strategy: "prefer_local",
      });
      await applySyncPull(merged);
      await setSkipLocalUpload(userId, false);
    } else {
      const pulled = await pullSync();
      await ingestCloudKeepLocal(pulled);
      await setSkipLocalUpload(userId, true);
    }
    await markMerged(userId);
    return;
  }

  if (skipUser === userId) {
    const pulled = await pullSync();
    await ingestCloudKeepLocal(pulled);
    return;
  }

  if (needsGuestChoice) {
    const pulled = await pullSync();
    await ingestCloudKeepLocal(pulled);
    return;
  }

  let result: SyncPullResponse;
  if (!userId || mergedUser !== userId) {
    result = await pullSync();
  } else if (hasLocalSyncPayload(snapshot)) {
    result = await fullSync(omitEmptyReplacements(snapshot));
  } else {
    result = await pullSync();
  }

  await applySyncPull(result);
  await markMerged(userId);
}
