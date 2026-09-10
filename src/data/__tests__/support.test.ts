import { describe, expect, it } from "@jest/globals";
import { canSubmitSupport } from "../support";

describe("canSubmitSupport", () => {
  it("requires username, a valid email, category, and a message of at least 8 characters", () => {
    expect(
      canSubmitSupport("sean", "sean@example.com", "bug", "Too short"),
    ).toBe(true);
    expect(
      canSubmitSupport("sean", "sean@example.com", "feedback", "Love it"),
    ).toBe(false);
    expect(
      canSubmitSupport("", "sean@example.com", "bug", "The rest timer froze."),
    ).toBe(false);
    expect(
      canSubmitSupport("sean", "not-an-email", "bug", "The rest timer froze."),
    ).toBe(false);
    expect(
      canSubmitSupport("sean", "sean@example.com", null, "The rest timer froze."),
    ).toBe(false);
  });
});
