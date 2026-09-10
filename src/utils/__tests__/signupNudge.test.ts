import { describe, expect, it } from "@jest/globals";
import {
  EMPTY_SIGNUP_NUDGE,
  parseSignupNudgeState,
  shouldShowSignupNudge,
  SIGNUP_NUDGE_SNOOZE_MS,
} from "../signupNudge";

describe("shouldShowSignupNudge", () => {
  const now = new Date("2026-09-10T12:00:00.000Z");

  it("hides for signed-in users", () => {
    expect(
      shouldShowSignupNudge({
        isSignedIn: true,
        sessionCount: 3,
        state: EMPTY_SIGNUP_NUDGE,
        now,
      }),
    ).toBe(false);
  });

  it("requires at least one logged session", () => {
    expect(
      shouldShowSignupNudge({
        isSignedIn: false,
        sessionCount: 0,
        state: EMPTY_SIGNUP_NUDGE,
        now,
      }),
    ).toBe(false);
  });

  it("shows for guests with sessions and no prior show", () => {
    expect(
      shouldShowSignupNudge({
        isSignedIn: false,
        sessionCount: 1,
        state: EMPTY_SIGNUP_NUDGE,
        now,
      }),
    ).toBe(true);
  });

  it("hides when permanently dismissed", () => {
    expect(
      shouldShowSignupNudge({
        isSignedIn: false,
        sessionCount: 2,
        state: {
          lastShownAt: "2026-08-01T00:00:00.000Z",
          dismissedAt: "2026-08-01T00:00:00.000Z",
        },
        now,
      }),
    ).toBe(false);
  });

  it("snoozes after a recent show", () => {
    expect(
      shouldShowSignupNudge({
        isSignedIn: false,
        sessionCount: 2,
        state: {
          lastShownAt: "2026-09-08T12:00:00.000Z",
          dismissedAt: null,
        },
        now,
      }),
    ).toBe(false);
  });

  it("shows again after the snooze window", () => {
    const lastShown = new Date(
      now.getTime() - SIGNUP_NUDGE_SNOOZE_MS - 1000,
    ).toISOString();
    expect(
      shouldShowSignupNudge({
        isSignedIn: false,
        sessionCount: 2,
        state: { lastShownAt: lastShown, dismissedAt: null },
        now,
      }),
    ).toBe(true);
  });
});

describe("parseSignupNudgeState", () => {
  it("normalizes invalid payloads", () => {
    expect(parseSignupNudgeState(null)).toEqual(EMPTY_SIGNUP_NUDGE);
    expect(
      parseSignupNudgeState({
        lastShownAt: "2026-09-01T00:00:00.000Z",
        dismissedAt: "",
      }),
    ).toEqual({
      lastShownAt: "2026-09-01T00:00:00.000Z",
      dismissedAt: null,
    });
  });
});
