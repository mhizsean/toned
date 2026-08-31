import AsyncStorage from "@react-native-async-storage/async-storage";
import { patchPreferences } from "../api/preferences";
import {
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATION_KINDS,
  NOTIFICATION_PREFS_KEY,
  NOTIFICATIONS_ENABLED_KEY,
  type NotificationKind,
  type NotificationPrefs,
} from "./constants";

const listeners = new Set<(prefs: NotificationPrefs) => void>();

const CLOUD_KEYS: Partial<Record<NotificationKind, string>> = {
  endOfDay: "notify_buddy_eod",
  buddyCompleted: "notify_buddy_completed",
  buddyStarted: "notify_buddy_started",
  buddyNudge: "notify_buddy_nudge",
  buddyReacted: "notify_buddy_reacted",
};

function coercePrefs(value: unknown): NotificationPrefs | null {
  if (!value || typeof value !== "object") return null;
  const next = { ...DEFAULT_NOTIFICATION_PREFS };
  let found = false;
  for (const kind of NOTIFICATION_KINDS) {
    if (typeof (value as Record<string, unknown>)[kind] === "boolean") {
      next[kind] = (value as NotificationPrefs)[kind];
      found = true;
    }
  }
  return found ? next : null;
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
      const coerced = coercePrefs(parsed);
      if (coerced) return coerced;
    } catch {
      // fall through to legacy / defaults
    }
  }

  const legacy = await AsyncStorage.getItem(NOTIFICATIONS_ENABLED_KEY);
  if (legacy === "false") {
    return Object.fromEntries(
      NOTIFICATION_KINDS.map((kind) => [kind, false]),
    ) as NotificationPrefs;
  }

  return { ...DEFAULT_NOTIFICATION_PREFS };
}

export async function setNotificationPref(
  kind: NotificationKind,
  enabled: boolean,
  options: { syncCloud?: boolean } = {},
): Promise<NotificationPrefs> {
  const next = { ...(await getNotificationPrefs()), [kind]: enabled };
  await persistPrefs(next);
  if (options.syncCloud !== false) {
    const field = CLOUD_KEYS[kind];
    if (field) {
      void patchPreferences({ [field]: enabled }).catch(() => undefined);
    }
  }
  return next;
}

export async function applyCloudBuddyPrefs(cloud: {
  notify_buddy_completed?: boolean;
  notify_buddy_started?: boolean;
  notify_buddy_nudge?: boolean;
  notify_buddy_eod?: boolean;
  notify_buddy_reacted?: boolean;
  notifications_enabled?: boolean;
}): Promise<NotificationPrefs> {
  const current = await getNotificationPrefs();
  const next: NotificationPrefs = {
    ...current,
    buddyCompleted: cloud.notify_buddy_completed ?? current.buddyCompleted,
    buddyStarted: cloud.notify_buddy_started ?? current.buddyStarted,
    buddyNudge: cloud.notify_buddy_nudge ?? current.buddyNudge,
    endOfDay: cloud.notify_buddy_eod ?? current.endOfDay,
    buddyReacted: cloud.notify_buddy_reacted ?? current.buddyReacted,
  };
  await persistPrefs(next);
  if (typeof cloud.notifications_enabled === "boolean") {
    await setNotificationsMaster(cloud.notifications_enabled, {
      syncCloud: false,
    });
  }
  return next;
}

export async function getNotificationsMaster(): Promise<boolean> {
  const stored = await AsyncStorage.getItem(NOTIFICATIONS_ENABLED_KEY);
  return stored !== "false";
}

export async function setNotificationsMaster(
  enabled: boolean,
  options: { syncCloud?: boolean } = {},
): Promise<boolean> {
  await AsyncStorage.setItem(NOTIFICATIONS_ENABLED_KEY, String(enabled));
  const prefs = await getNotificationPrefs();
  listeners.forEach((listener) => listener(prefs));
  if (options.syncCloud !== false) {
    void patchPreferences({ notifications_enabled: enabled }).catch(
      () => undefined,
    );
  }
  return enabled;
}

async function persistPrefs(prefs: NotificationPrefs): Promise<void> {
  await AsyncStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(prefs));
  listeners.forEach((listener) => listener(prefs));
}
