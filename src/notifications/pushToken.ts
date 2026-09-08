import "./silenceExpoGoPush";
import { isRunningInExpoGo } from "expo";
import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import {
  registerBuddyPushToken,
  unregisterBuddyPushToken,
} from "../api/buddy";

let currentToken: string | null = null;

export async function syncBuddyPushToken(): Promise<void> {
  if (Platform.OS === "web" || isRunningInExpoGo()) return;
  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId as
      | string
      | undefined;
    if (!projectId) return;
    const result = await Notifications.getExpoPushTokenAsync({ projectId });
    currentToken = result.data;
    await registerBuddyPushToken(currentToken);
  } catch {
    // Expo Go, simulator, or signed-out request
  }
}

export async function clearBuddyPushToken(): Promise<void> {
  const token = currentToken;
  currentToken = null;
  if (!token) return;
  try {
    await unregisterBuddyPushToken(token);
  } catch {
    // already signed out
  }
}
