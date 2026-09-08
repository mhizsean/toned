import "./silenceExpoGoPush";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { ANDROID_CHANNEL_ID } from "./constants";

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    // Handler only runs while the app is open. Rest already vibrates in-app.
    const type = notification.request.content.data?.type;
    const show = type !== "rest";
    return {
      shouldShowBanner: show,
      shouldShowList: show,
      shouldPlaySound: show,
      shouldSetBadge: false,
    };
  },
});

let channelReady = false;

async function ensureAndroidChannel(): Promise<void> {
  if (channelReady || Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: "Workout reminders",
    importance: Notifications.AndroidImportance.HIGH,
  });
  channelReady = true;
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.status === "granted") return true;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.status === "granted";
  } catch {
    return false;
  }
}

export async function cancelNotification(identifier: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  } catch {
    // Expo Go / web / missing native module
  }
}

export async function scheduleAt(input: {
  identifier: string;
  title: string;
  body: string;
  fireAt: Date;
  type:
    | "end-of-day"
    | "session-inactivity"
    | "rest"
    | "morning-plan"
    | "streak-at-risk"
    | "weekly-plan";
}): Promise<void> {
  const when = input.fireAt.getTime();
  if (when <= Date.now() + 1000) return;
  try {
    await ensureAndroidChannel();
    await Notifications.cancelScheduledNotificationAsync(input.identifier);
    await Notifications.scheduleNotificationAsync({
      identifier: input.identifier,
      content: {
        title: input.title,
        body: input.body,
        sound: true,
        data: { type: input.type },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: input.fireAt,
        channelId: ANDROID_CHANNEL_ID,
      },
    });
  } catch {
    // Expo Go / web / missing native module
  }
}

export function addNotificationResponseListener(
  handler: (type: string | undefined) => void,
): { remove: () => void } {
  try {
    return Notifications.addNotificationResponseReceivedListener((response) => {
      const type = response.notification.request.content.data?.type;
      handler(typeof type === "string" ? type : undefined);
    });
  } catch {
    return { remove() {} };
  }
}

export function addNotificationReceivedListener(
  handler: (type: string | undefined) => void,
): { remove: () => void } {
  try {
    return Notifications.addNotificationReceivedListener((notification) => {
      const type = notification.request.content.data?.type;
      handler(typeof type === "string" ? type : undefined);
    });
  } catch {
    return { remove() {} };
  }
}
