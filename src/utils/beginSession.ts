import { Alert } from "react-native";
import { useWorkoutStore } from "../store/workoutStore";
import { WorkoutSet } from "../types";

export const REPLACE_ACTIVE_SESSION_TITLE = "Replace current session?";
export const REPLACE_ACTIVE_SESSION_MESSAGE =
  "You already have a session in progress. Starting a new one discards the current session and any sets you've logged.";

export function confirmReplaceActiveSession({
  onConfirm,
  onResume,
}: {
  onConfirm: () => void;
  onResume?: () => void;
}) {
  Alert.alert(REPLACE_ACTIVE_SESSION_TITLE, REPLACE_ACTIVE_SESSION_MESSAGE, [
    { text: "Cancel", style: "cancel" },
    ...(onResume
      ? [{ text: "Resume current", onPress: onResume }]
      : []),
    {
      text: "Start new",
      style: "destructive" as const,
      onPress: onConfirm,
    },
  ]);
}

export async function beginSession(
  exercises: { name: string; sets: WorkoutSet[] }[] = [],
): Promise<void> {
  const { activeSession, startSession, openSessionSheet } =
    useWorkoutStore.getState();
  if (!activeSession) {
    await startSession(exercises);
    return;
  }

  confirmReplaceActiveSession({
    onResume: () => openSessionSheet(),
    onConfirm: () => {
      void startSession(exercises);
    },
  });
}
