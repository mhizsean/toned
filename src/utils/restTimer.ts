import { Platform, Vibration } from "react-native";

export const DEFAULT_REST_SECONDS = 90;

export function getRestRemainingSeconds(
  endsAtMs: number,
  now: number = Date.now(),
): number {
  return Math.max(0, Math.ceil((endsAtMs - now) / 1000));
}

/** Format remaining rest time, e.g. "90s", "1:05". */
export function formatRestCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  if (minutes <= 0) return `${seconds}s`;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** Device vibration when rest ends — replace/add local notifications later. */
export function signalRestComplete(): void {
  if (Platform.OS === "web") return;
  Vibration.vibrate([0, 280, 120, 280, 120, 420]);
}
