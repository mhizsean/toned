import { beforeEach, describe, expect, it } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Session } from "../../types";
import {
  CURRENT_WELCOME_VERSION,
  WELCOME_VERSION_KEY,
  getWelcomeCta,
  hasWorkoutSetup,
  markWelcomeSeen,
  shouldShowWelcome,
} from "../welcome";

describe("hasWorkoutSetup", () => {
  it("is false for empty schedule and no sessions", () => {
    expect(hasWorkoutSetup({}, [])).toBe(false);
  });

  it("is true when a day is configured", () => {
    expect(
      hasWorkoutSetup(
        {
          Mon: { type: "gym", focuses: ["Upper Body"], exercises: [] },
        },
        [],
      ),
    ).toBe(true);
  });

  it("is true when the user has session history", () => {
    const sessions: Session[] = [
      { id: "1", date: "2026-07-14T10:00:00", exercises: [] },
    ];
    expect(hasWorkoutSetup({}, sessions)).toBe(true);
  });
});

describe("getWelcomeCta", () => {
  it("routes new users into plan setup", () => {
    expect(getWelcomeCta(false)).toEqual({
      label: "ENTER YOUR PLAN",
      route: "/plan",
    });
  });

  it("routes returning users home", () => {
    expect(getWelcomeCta(true)).toEqual({
      label: "GET TONED!",
      route: "/",
    });
  });
});

describe("welcome persistence", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("shows welcome when no version has been saved", async () => {
    await expect(shouldShowWelcome()).resolves.toBe(true);
  });

  it("hides welcome after the current version is marked seen", async () => {
    await markWelcomeSeen();
    await expect(shouldShowWelcome()).resolves.toBe(false);
    await expect(AsyncStorage.getItem(WELCOME_VERSION_KEY)).resolves.toBe(
      CURRENT_WELCOME_VERSION,
    );
  });

  it("shows welcome again when a prior version was seen", async () => {
    await AsyncStorage.setItem(WELCOME_VERSION_KEY, "1");
    await expect(shouldShowWelcome()).resolves.toBe(true);
  });
});
