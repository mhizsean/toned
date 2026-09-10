import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";

export const SIGNUP_NUDGE_STORAGE_KEY = "toned_signup_nudge";

/** Hide after a show for this long unless permanently dismissed. */
export const SIGNUP_NUDGE_SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

export const SIGNUP_NUDGE_MIN_SESSIONS = 1;

export type SignupNudgeState = {
  lastShownAt: string | null;
  dismissedAt: string | null;
};

export const EMPTY_SIGNUP_NUDGE: SignupNudgeState = {
  lastShownAt: null,
  dismissedAt: null,
};

export function parseSignupNudgeState(raw: unknown): SignupNudgeState {
  if (!raw || typeof raw !== "object") return { ...EMPTY_SIGNUP_NUDGE };
  const lastShownAt = (raw as SignupNudgeState).lastShownAt;
  const dismissedAt = (raw as SignupNudgeState).dismissedAt;
  return {
    lastShownAt:
      typeof lastShownAt === "string" && lastShownAt.trim() ? lastShownAt : null,
    dismissedAt:
      typeof dismissedAt === "string" && dismissedAt.trim()
        ? dismissedAt
        : null,
  };
}

export function shouldShowSignupNudge(input: {
  isSignedIn: boolean;
  sessionCount: number;
  state: SignupNudgeState;
  now?: Date;
}): boolean {
  if (input.isSignedIn) return false;
  if (input.sessionCount < SIGNUP_NUDGE_MIN_SESSIONS) return false;
  if (input.state.dismissedAt) return false;

  const now = input.now ?? new Date();
  if (!input.state.lastShownAt) return true;

  const shownAt = new Date(input.state.lastShownAt).getTime();
  if (!Number.isFinite(shownAt)) return true;
  return now.getTime() - shownAt >= SIGNUP_NUDGE_SNOOZE_MS;
}

export async function loadSignupNudgeState(): Promise<SignupNudgeState> {
  try {
    const raw = await AsyncStorage.getItem(SIGNUP_NUDGE_STORAGE_KEY);
    if (!raw) return { ...EMPTY_SIGNUP_NUDGE };
    return parseSignupNudgeState(JSON.parse(raw));
  } catch {
    return { ...EMPTY_SIGNUP_NUDGE };
  }
}

async function persistSignupNudgeState(
  state: SignupNudgeState,
): Promise<SignupNudgeState> {
  await AsyncStorage.setItem(SIGNUP_NUDGE_STORAGE_KEY, JSON.stringify(state));
  return state;
}

export async function markSignupNudgeShown(
  now: Date = new Date(),
): Promise<SignupNudgeState> {
  const current = await loadSignupNudgeState();
  return persistSignupNudgeState({
    ...current,
    lastShownAt: now.toISOString(),
  });
}

export async function markSignupNudgeDismissed(
  now: Date = new Date(),
): Promise<SignupNudgeState> {
  const current = await loadSignupNudgeState();
  const iso = now.toISOString();
  return persistSignupNudgeState({
    lastShownAt: current.lastShownAt ?? iso,
    dismissedAt: iso,
  });
}

export async function clearSignupNudgeState(): Promise<void> {
  await AsyncStorage.removeItem(SIGNUP_NUDGE_STORAGE_KEY);
}

/** After a guest saves a workout — soft prompt once eligible. */
export async function maybePromptSignupNudgeAfterSession(input: {
  isSignedIn: boolean;
  sessionCount: number;
  onSignUp: () => void;
}): Promise<boolean> {
  if (input.isSignedIn) return false;
  const state = await loadSignupNudgeState();
  if (
    !shouldShowSignupNudge({
      isSignedIn: input.isSignedIn,
      sessionCount: input.sessionCount,
      state,
    })
  ) {
    return false;
  }

  await markSignupNudgeShown();

  Alert.alert(
    "Save your progress?",
    "Create a free account to back up workouts and sync across devices.",
    [
      {
        text: "Not now",
        style: "cancel",
        onPress: () => {
          void markSignupNudgeDismissed();
        },
      },
      {
        text: "Sign up",
        onPress: input.onSignUp,
      },
    ],
  );
  return true;
}
