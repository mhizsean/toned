import { describe, expect, it } from "@jest/globals";
import {
  BUNDLED_AVATAR_OPTIONS,
  avatarImageSource,
  isBundledAvatarId,
  mergeAvatarCatalogues,
} from "../profileAvatars";
import { avatarImageUrl } from "../../utils/avatarUrl";

describe("profileAvatars", () => {
  it("ships the bundled portrait set", () => {
    const ids = BUNDLED_AVATAR_OPTIONS.map((avatar) => avatar.id);
    expect(ids).toEqual([
      "toned-avatar-11",
      "toned-avatar-12",
      "toned-avatar-13",
      "toned-avatar-14",
      "toned-avatar-16",
      "toned-avatar-18",
      "toned-avatar-19",
      "toned-avatar-20",
    ]);
  });

  it("keeps bundled portraits when the API is stale", () => {
    const merged = mergeAvatarCatalogues([
      { id: "toned-avatar-11", url: "/profile/avatars/toned-avatar-11" },
      { id: "toned-avatar-01", url: "/profile/avatars/toned-avatar-01" },
      { id: "toned-avatar-02", url: "/profile/avatars/toned-avatar-02" },
    ]);
    expect(merged.map((avatar) => avatar.id)).toEqual(
      BUNDLED_AVATAR_OPTIONS.map((avatar) => avatar.id),
    );
    expect(merged.map((avatar) => avatar.id)).not.toContain("toned-avatar-01");
    expect(merged.map((avatar) => avatar.id)).not.toContain("toned-avatar-02");
  });

  it("uses bundled assets for known portraits", () => {
    expect(avatarImageSource("toned-avatar-11")).not.toEqual({
      uri: avatarImageUrl("toned-avatar-11"),
    });
  });

  it("rejects portraits that were removed from the set", () => {
    expect(isBundledAvatarId("toned-avatar-11")).toBe(true);
    expect(isBundledAvatarId("toned-avatar-01")).toBe(false);
    expect(isBundledAvatarId("toned-avatar-02")).toBe(false);
    expect(isBundledAvatarId(null)).toBe(false);
  });
});
