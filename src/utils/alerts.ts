import { Alert } from "react-native";
import { router } from "expo-router";
import { AUTH_ROUTES } from "../constants/auth";
import { useProfileStore } from "../store/profileStore";

type ConfirmDestructiveOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
};

export function confirmDestructive({
  title,
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  onConfirm,
}: ConfirmDestructiveOptions) {
  Alert.alert(title, message, [
    { text: cancelLabel, style: "cancel" },
    { text: confirmLabel, style: "destructive", onPress: onConfirm },
  ]);
}

export function confirmDeleteCustomExercise(
  name: string,
  onConfirm: () => void,
) {
  confirmDestructive({
    title: "Delete custom exercise?",
    message: `“${name}” is a custom exercise. Removing it deletes it from your library for good. This cannot be undone.`,
    confirmLabel: "Delete",
    onConfirm,
  });
}

export const SIGN_IN_TO_SAVE_EXERCISE = {
  title: "Sign in to save",
  message: "Sign in to save exercises to your library.",
};

export const SIGN_IN_TO_SAVE_TEMPLATE = {
  title: "Sign in to save",
  message: "Sign in to save this template.",
};

export const SIGN_IN_TO_EDIT_TEMPLATE = {
  title: "Sign in to edit",
  message: "Sign in to edit and save this template.",
};

export const SIGN_IN_TO_INVITE_BUDDY = {
  title: "Sign in to invite",
  message: "Sign in to invite a workout buddy.",
};

export const SYNC_LOCAL_DATA_TITLE = "Add this device's data?";
export const SYNC_LOCAL_DATA_MESSAGE =
  "You have workouts, a weekly plan, or a saved library on this phone. Add them to your account so they're backed up and available on other devices?";

type SignInPrompt = {
  title: string;
  message: string;
};

/** Returns true if the user is signed in; otherwise shows a sign-in alert. */
export function promptSignIn({ title, message }: SignInPrompt): boolean {
  if (useProfileStore.getState().isSignedIn) return true;
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    {
      text: "Sign in",
      onPress: () => router.push(AUTH_ROUTES.login),
    },
  ]);
  return false;
}

/** Ask whether guest data on this device should be uploaded after sign-in. */
export function confirmSyncLocalData(): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    Alert.alert(
      SYNC_LOCAL_DATA_TITLE,
      SYNC_LOCAL_DATA_MESSAGE,
      [
        { text: "Not now", style: "cancel", onPress: () => finish(false) },
        { text: "Add to account", onPress: () => finish(true) },
      ],
      { cancelable: true, onDismiss: () => finish(false) },
    );
  });
}
