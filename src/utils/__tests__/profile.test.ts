import { describe, expect, it } from "@jest/globals";
import {
  cloneProfile,
  displayNameFromEmail,
  getAvatarInitial,
  parseGoalsParam,
  paramValue,
  profilesEqual,
} from "../profile";
import { EMPTY_PROFILE } from "../../types/profile";

describe("getAvatarInitial", () => {
  it("prefers the name", () => {
    expect(getAvatarInitial("Sean", "sean@example.com")).toBe("S");
  });

  it("falls back to email", () => {
    expect(getAvatarInitial("", "www@example.com")).toBe("W");
  });

  it("falls back to a question mark", () => {
    expect(getAvatarInitial("", "")).toBe("?");
  });
});

describe("displayNameFromEmail", () => {
  it("capitalizes the local part", () => {
    expect(displayNameFromEmail("sean@example.com")).toBe("Sean");
  });
});

describe("parseGoalsParam", () => {
  it("parses valid goal ids", () => {
    expect(parseGoalsParam("tone-up,build-muscle")).toEqual([
      "tone-up",
      "build-muscle",
    ]);
  });

  it("ignores unknown values", () => {
    expect(parseGoalsParam("tone-up,not-a-goal")).toEqual(["tone-up"]);
  });
});

describe("paramValue", () => {
  it("unwraps array params", () => {
    expect(paramValue(["a", "b"])).toBe("a");
    expect(paramValue("solo")).toBe("solo");
  });
});

describe("profilesEqual", () => {
  it("compares profile fields including goals", () => {
    const base = {
      ...EMPTY_PROFILE,
      name: "Sam",
      email: "you@example.com",
      goals: ["tone-up" as const],
    };
    expect(profilesEqual(base, cloneProfile(base))).toBe(true);
    expect(
      profilesEqual(base, { ...base, goals: ["build-muscle"] }),
    ).toBe(false);
    expect(profilesEqual(base, { ...base, name: "Other" })).toBe(false);
  });

  it("compares train location and favourite exercises", () => {
    const base = {
      ...EMPTY_PROFILE,
      trainLocation: "commercial" as const,
      favouriteExercises: ["Hip Thrust"],
    };
    expect(profilesEqual(base, cloneProfile(base))).toBe(true);
    expect(
      profilesEqual(base, { ...base, trainLocation: "home" }),
    ).toBe(false);
    expect(
      profilesEqual(base, {
        ...base,
        favouriteExercises: ["Hip Thrust", "Squat"],
      }),
    ).toBe(false);
  });

  it("compares avatar id", () => {
    const base = {
      ...EMPTY_PROFILE,
      avatarId: "toned-avatar-01",
    };
    expect(profilesEqual(base, cloneProfile(base))).toBe(true);
    expect(profilesEqual(base, { ...base, avatarId: null })).toBe(false);
  });
});
