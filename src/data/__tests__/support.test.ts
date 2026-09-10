import { describe, expect, it } from "@jest/globals";
import { canSubmitSupport } from "../support";

describe("canSubmitSupport", () => {
  it("requires username, category, and a message of at least 8 characters", () => {
    expect(canSubmitSupport("sean", "bug", "Too short")).toBe(true);
    expect(canSubmitSupport("sean", "feedback", "Love it")).toBe(false);
    expect(canSubmitSupport("", "bug", "The rest timer froze.")).toBe(false);
    expect(canSubmitSupport("sean", null, "The rest timer froze.")).toBe(false);
  });
});
