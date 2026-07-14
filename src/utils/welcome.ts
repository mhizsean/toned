import AsyncStorage from "@react-native-async-storage/async-storage";
import { Session, WeeklySchedule } from "../types";
import { isDayConfigured } from "../data/exerciseTypes";

export const WELCOME_VERSION_KEY = "toned_welcome_version";

/** Bump when the welcome / entry screen should show again (e.g. major redesign). */
export const CURRENT_WELCOME_VERSION = "2";

export type WelcomeRoute = "/" | "/plan";

export function hasWorkoutSetup(
  weeklySchedule: WeeklySchedule,
  sessions: Session[],
): boolean {
  if (sessions.length > 0) return true;
  return Object.values(weeklySchedule).some((day) => isDayConfigured(day));
}

export function getWelcomeCta(hasSetup: boolean): {
  label: string;
  route: WelcomeRoute;
} {
  if (hasSetup) {
    return { label: "GET TONED!", route: "/" };
  }
  return { label: "ENTER YOUR PLAN", route: "/plan" };
}

export async function shouldShowWelcome(): Promise<boolean> {
  try {
    const seen = await AsyncStorage.getItem(WELCOME_VERSION_KEY);
    return seen !== CURRENT_WELCOME_VERSION;
  } catch {
    return true;
  }
}

export async function markWelcomeSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(WELCOME_VERSION_KEY, CURRENT_WELCOME_VERSION);
  } catch (e) {
    console.error("Failed to persist welcome version", e);
  }
}
