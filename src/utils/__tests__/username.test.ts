import { describe, expect, it } from "@jest/globals";
import {
  formatUsernameInput,
  isValidUsername,
  normalizeUsername,
  profileDisplayHandle,
  profileDisplayName,
} from "../username";

describe("username helpers", () => {
  it("normalizes case, spaces, and a leading @", () => {
    expect(normalizeUsername(" @Sean_1 ")).toBe("sean_1");
  });

  it("accepts valid handles", () => {
    expect(isValidUsername("sean")).toBe(true);
    expect(isValidUsername("lift_with_s")).toBe(true);
    expect(isValidUsername("a12")).toBe(true);
  });

  it("rejects invalid handles", () => {
    expect(isValidUsername("ab")).toBe(false);
    expect(isValidUsername("1sean")).toBe(false);
    expect(isValidUsername("sean-ss")).toBe(false);
    expect(isValidUsername("sean ss")).toBe(false);
  });

  it("caps input at 20 characters", () => {
    expect(formatUsernameInput("A".repeat(24))).toHaveLength(20);
  });

  it("prefers a display name, then @username", () => {
    expect(profileDisplayName({ name: "Sean", username: "seanseun" })).toBe(
      "Sean",
    );
    expect(profileDisplayName({ name: "", username: "seanseun" })).toBe(
      "@seanseun",
    );
    expect(
      profileDisplayName({
        name: "Seanseun.ss",
        email: "seanseun.ss@gmail.com",
        username: "seanseun",
      }),
    ).toBe("@seanseun");
    expect(profileDisplayName({ name: "", username: "" })).toBe("Athlete");
    expect(profileDisplayHandle({ username: "seanseun" })).toBe("@seanseun");
    expect(profileDisplayHandle({ username: "" })).toBeUndefined();
  });
});
