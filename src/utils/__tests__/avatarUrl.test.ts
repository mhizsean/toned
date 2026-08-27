import { describe, expect, it } from "@jest/globals";
import { avatarImageUrl } from "../avatarUrl";
import { getApiBaseUrl } from "../../api/config";

describe("avatarImageUrl", () => {
  it("points at the public avatar file endpoint", () => {
    expect(avatarImageUrl("toned-avatar-01")).toBe(
      `${getApiBaseUrl()}/profile/avatars/toned-avatar-01`,
    );
  });
});
