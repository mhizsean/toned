import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATION_KINDS,
  NOTIFICATION_PREFS_KEY,
  NOTIFICATIONS_ENABLED_KEY,
  type NotificationKind,
  type NotificationPrefs,
} from "./constants";

const listeners = new Set<(prefs: NotificationPrefs) => void>();

function isPrefs(value: unknown): value is NotificationPrefs {
  if (!value || typeof value !== "object") return false;
  return NOTIFICATION_KINDS.every((kind) => typeof (value as NotificationPrefs)[kind] === "boolean");
}

export function anyNotificationEnabled(prefs: NotificationPrefs): boolean {
  return NOTIFICATION_KINDS.some((kind) => prefs[kind]);
}

export function subscribeNotificationPrefs(
  listener: (prefs: NotificationPrefs) => void,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function getNotificationPrefs(): Promise<NotificationPrefs> {
  const stored = await AsyncStorage.getItem(NOTIFICATION_PREFS_KEY);
  if (stored) {
    try {
      const parsed: unknown = JSON.parse(stored);
      if (isPrefs(parsed)) return parsed;
    } catch {
      // fall through to legacy / defaults
    }
  }

  const legacy = await AsyncStorage.getItem(NOTIFICATIONS_ENABLED_KEY);
  if (legacy === "false") {
    return {
      endOfDay: false,
      sessionInactivity: false,
      restComplete: false,
      morningPlan: false,
      streakAtRisk: false,
      weeklyPlan: false,
    };
  }

  return { ...DEFAULT_NOTIFICATION_PREFS };
}

export async function setNotificationPref(
  kind: NotificationKind,
  enabled: boolean,
): Promise<NotificationPrefs> {
  const next = { ...(await getNotificationPrefs()), [kind]: enabled };
  await persistPrefs(next);
  return next;
}

async function persistPrefs(prefs: NotificationPrefs): Promise<void> {
  await AsyncStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(prefs));
  await AsyncStorage.setItem(
    NOTIFICATIONS_ENABLED_KEY,
    String(anyNotificationEnabled(prefs)),
  );
  listeners.forEach((listener) => listener(prefs));
}
