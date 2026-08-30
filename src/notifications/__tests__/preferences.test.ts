import { beforeEach, describe, expect, it } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATIONS_ENABLED_KEY,
} from "../constants";
import {
  anyNotificationEnabled,
  getNotificationPrefs,
  setNotificationPref,
} from "../preferences";

describe("notification prefs", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("defaults every reminder on", async () => {
    await expect(getNotificationPrefs()).resolves.toEqual(
      DEFAULT_NOTIFICATION_PREFS,
    );
    expect(anyNotificationEnabled(DEFAULT_NOTIFICATION_PREFS)).toBe(true);
  });

  it("migrates the old master-off switch to every reminder off", async () => {
    await AsyncStorage.setItem(NOTIFICATIONS_ENABLED_KEY, "false");
    const prefs = await getNotificationPrefs();
    expect(anyNotificationEnabled(prefs)).toBe(false);
  });

  it("can turn a single reminder off", async () => {
    const next = await setNotificationPref("endOfDay", false);
    expect(next.endOfDay).toBe(false);
    expect(next.morningPlan).toBe(true);
  });
});
