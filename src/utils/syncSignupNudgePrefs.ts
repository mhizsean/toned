import { patchPreferences } from "../api/preferences";
import {
  clearSignupNudgeState,
  loadSignupNudgeState,
} from "./signupNudge";

/** Push local guest nudge timestamps to cloud prefs after sign-in, then clear local. */
export async function syncSignupNudgePrefsAfterSignIn(): Promise<void> {
  const local = await loadSignupNudgeState();
  if (!local.lastShownAt && !local.dismissedAt) {
    await clearSignupNudgeState();
    return;
  }

  try {
    await patchPreferences({
      ...(local.lastShownAt
        ? { signup_nudge_last_shown_at: local.lastShownAt }
        : {}),
      ...(local.dismissedAt
        ? { signup_nudge_dismissed_at: local.dismissedAt }
        : {}),
    });
  } catch {
    // keep local until a later sync attempt
    return;
  }

  await clearSignupNudgeState();
}
