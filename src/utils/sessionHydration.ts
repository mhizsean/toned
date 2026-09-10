import {
  hydrateSessionFromMe,
  type HydrateSessionResult,
} from "../api/auth";
import { useProfileStore } from "../store/profileStore";
import { useSessionTemplateStore } from "../store/sessionTemplateStore";
import { useWorkoutStore } from "../store/workoutStore";
import { syncSignedInCloudData } from "./cloudSync";
import { refreshCatalogueForCurrentUser } from "./exerciseCatalogue";
import { syncSignupNudgePrefsAfterSignIn } from "./syncSignupNudgePrefs";

/**
 * Apply GET /auth/me to the local profile store.
 * Returns the hydrate result so callers can branch (e.g. block navigation on 401).
 */
export async function syncLocalProfileFromMe(
  fallbackEmail?: string,
): Promise<HydrateSessionResult> {
  const result = await hydrateSessionFromMe();
  const { signIn, signOut } = useProfileStore.getState();

  if (result.status === "ok") {
    const email = result.user.email?.trim() || fallbackEmail?.trim() || "";
    if (email) {
      await signIn({
        email,
        id: result.user.id,
        username: result.user.username ?? undefined,
      });
    }
    return result;
  }

  if (result.status === "unauthorized") {
    await signOut();
  }

  return result;
}

/** Merge or full-sync workouts, library, schedule, templates, and prefs after a session is confirmed. */
export async function pullSignedInCloudData(options?: {
  offerLocalMerge?: boolean;
}) {
  void useProfileStore.getState().loadAvatars();
  void useProfileStore.getState().pullCloudProfile();
  void refreshCatalogueForCurrentUser();
  try {
    await syncSignedInCloudData(
      options?.offerLocalMerge ? "after-auth" : "auto",
    );
  } catch {
    void useWorkoutStore.getState().pullCloudLibraryAndCustoms();
    void useWorkoutStore.getState().pullCloudWorkouts();
    void useSessionTemplateStore.getState().pullCloudTemplates();
  }
  void syncSignupNudgePrefsAfterSignIn();
}
