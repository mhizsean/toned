import type { ImageSourcePropType } from "react-native";
import type { ProfileAvatarOption } from "../api/types/profile";
import { avatarImageUrl } from "../utils/avatarUrl";

const BUNDLED_SOURCES: Record<string, ImageSourcePropType> = {
  "toned-avatar-11": require("../../assets/toned-10-profile-avatars/toned-avatar-11.jpg"),
  "toned-avatar-12": require("../../assets/toned-10-profile-avatars/toned-avatar-12.jpg"),
  "toned-avatar-13": require("../../assets/toned-10-profile-avatars/toned-avatar-13.jpg"),
  "toned-avatar-14": require("../../assets/toned-10-profile-avatars/toned-avatar-14.jpg"),
  "toned-avatar-16": require("../../assets/toned-10-profile-avatars/toned-avatar-16.jpg"),
  "toned-avatar-18": require("../../assets/toned-10-profile-avatars/toned-avatar-18.jpg"),
  "toned-avatar-19": require("../../assets/toned-10-profile-avatars/toned-avatar-19.jpg"),
  "toned-avatar-20": require("../../assets/toned-10-profile-avatars/toned-avatar-20.jpg"),
};

export const BUNDLED_AVATAR_OPTIONS: ProfileAvatarOption[] = Object.keys(
  BUNDLED_SOURCES,
)
  .sort()
  .map((id) => ({
    id,
    url: `/profile/avatars/${id}`,
  }));

export function isBundledAvatarId(
  avatarId: string | null | undefined,
): avatarId is string {
  return Boolean(avatarId && avatarId in BUNDLED_SOURCES);
}

export function mergeAvatarCatalogues(
  fromApi: ProfileAvatarOption[],
): ProfileAvatarOption[] {
  const byId = new Map<string, ProfileAvatarOption>();
  for (const item of BUNDLED_AVATAR_OPTIONS) {
    byId.set(item.id, item);
  }
  for (const item of fromApi) {
    if (item?.id && isBundledAvatarId(item.id)) byId.set(item.id, item);
  }
  return [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
}

export function avatarImageSource(avatarId: string): ImageSourcePropType {
  return BUNDLED_SOURCES[avatarId] ?? { uri: avatarImageUrl(avatarId) };
}
