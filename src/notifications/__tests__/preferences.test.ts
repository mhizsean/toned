import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATIONS_ENABLED_KEY,
} from "../constants";
import {
  anyNotificationEnabled,
  getNotificationPrefs,
  getNotificationsMaster,
  setNotificationPref,
  setNotificationsMaster,
} from "../preferences";

jest.mock("../../api/preferences", () => ({
  patchPreferences: jest.fn(async () => ({})),
}));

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

  it("keeps older stored prefs and fills new buddy toggles from defaults", async () => {
    await AsyncStorage.setItem(
      "toned_notification_prefs",
      JSON.stringify({
        endOfDay: false,
        sessionInactivity: true,
        restComplete: true,
        morningPlan: true,
        streakAtRisk: true,
        weeklyPlan: true,
      }),
    );
    const prefs = await getNotificationPrefs();
    expect(prefs.endOfDay).toBe(false);
    expect(prefs.buddyCompleted).toBe(true);
    expect(prefs.buddyStarted).toBe(false);
    expect(prefs.buddyReacted).toBe(false);
  });

  it("can mute every notification without clearing individual toggles", async () => {
    await setNotificationPref("endOfDay", false, { syncCloud: false });
    await setNotificationsMaster(false, { syncCloud: false });
    await expect(getNotificationsMaster()).resolves.toBe(false);
    const prefs = await getNotificationPrefs();
    expect(prefs.endOfDay).toBe(false);
    expect(prefs.morningPlan).toBe(true);
    await setNotificationPref("morningPlan", false, { syncCloud: false });
    await expect(getNotificationsMaster()).resolves.toBe(false);
    await setNotificationsMaster(true, { syncCloud: false });
    await expect(getNotificationsMaster()).resolves.toBe(true);
    await expect(getNotificationPrefs()).resolves.toMatchObject({
      endOfDay: false,
      morningPlan: false,
    });
  });
});
