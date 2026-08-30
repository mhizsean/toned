import { describe, expect, it } from "@jest/globals";
import {
  BUNDLED_AVATAR_OPTIONS,
  avatarImageSource,
  mergeAvatarCatalogues,
} from "../profileAvatars";
import { avatarImageUrl } from "../../utils/avatarUrl";

describe("profileAvatars", () => {
  it("ships the full bundled portrait set", () => {
    const ids = BUNDLED_AVATAR_OPTIONS.map((avatar) => avatar.id);
    expect(ids).toContain("toned-avatar-01");
    expect(ids).toContain("toned-avatar-22");
    expect(ids).toHaveLength(22);
  });

  it("keeps bundled portraits when the API is stale", () => {
    const merged = mergeAvatarCatalogues([
      { id: "toned-avatar-01", url: "/profile/avatars/toned-avatar-01" },
    ]);
    expect(merged.map((avatar) => avatar.id)).toEqual(
      expect.arrayContaining(["toned-avatar-01", "toned-avatar-22"]),
    );
    expect(merged).toHaveLength(22);
  });

  it("uses bundled assets for known portraits", () => {
    expect(avatarImageSource("toned-avatar-11")).not.toEqual({
      uri: avatarImageUrl("toned-avatar-11"),
    });
  });
});
