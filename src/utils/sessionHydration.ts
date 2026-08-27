import {
  hydrateSessionFromMe,
  type HydrateSessionResult,
} from "../api/auth";
import { useProfileStore } from "../store/profileStore";
import { useWorkoutStore } from "../store/workoutStore";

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
      await signIn({ email, id: result.user.id });
    }
    return result;
  }

  if (result.status === "unauthorized") {
    await signOut();
  }

  return result;
}

/** Pull library, schedule, and profile after a session is confirmed. */
export function pullSignedInCloudData() {
  void useWorkoutStore.getState().pullCloudLibraryAndCustoms();
  void useProfileStore.getState().pullCloudProfile();
  void useProfileStore.getState().loadAvatars();
}
