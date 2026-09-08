import {
  hydrateSessionFromMe,
  type HydrateSessionResult,
} from "../api/auth";
import { useProfileStore } from "../store/profileStore";
import { useSessionTemplateStore } from "../store/sessionTemplateStore";
import { useWorkoutStore } from "../store/workoutStore";
import { refreshCatalogueForCurrentUser } from "./exerciseCatalogue";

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

/** Pull library, schedule, workouts, profile, and saved templates after a session is confirmed. */
export function pullSignedInCloudData() {
  void useWorkoutStore.getState().pullCloudLibraryAndCustoms();
  void useWorkoutStore.getState().pullCloudWorkouts();
  void useProfileStore.getState().pullCloudProfile();
  void useProfileStore.getState().loadAvatars();
  void useSessionTemplateStore.getState().pullCloudTemplates();
  void refreshCatalogueForCurrentUser();
}
