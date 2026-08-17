import { describe, expect, it } from "@jest/globals";
import {
  EXERCISE_MEDIA_BASE,
  extraString,
  resolveExerciseMediaUrl,
} from "../exerciseMedia";

describe("resolveExerciseMediaUrl", () => {
  it("returns undefined for empty values", () => {
    expect(resolveExerciseMediaUrl(undefined)).toBeUndefined();
    expect(resolveExerciseMediaUrl("  ")).toBeUndefined();
  });

  it("keeps absolute urls", () => {
    expect(resolveExerciseMediaUrl("https://cdn.example/a.gif")).toBe(
      "https://cdn.example/a.gif",
    );
  });

  it("prefixes relative dataset paths", () => {
    expect(resolveExerciseMediaUrl("videos/0002-Hy9D21L.gif")).toBe(
      `${EXERCISE_MEDIA_BASE}videos/0002-Hy9D21L.gif`,
    );
  });
});

describe("extraString", () => {
  it("reads the first present string key", () => {
    expect(
      extraString({ gif_url: "videos/a.gif", image: "images/a.jpg" }, "gif_url"),
    ).toBe("videos/a.gif");
  });
});
