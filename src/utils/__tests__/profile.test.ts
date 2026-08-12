import { describe, expect, it } from "@jest/globals";
import {
  displayNameFromEmail,
  getAvatarInitial,
  parseGoalsParam,
  paramValue,
} from "../profile";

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
