import type { ImageSourcePropType } from "react-native";
import type { ProfileAvatarOption } from "../api/types/profile";
import { avatarImageUrl } from "../utils/avatarUrl";

const BUNDLED_SOURCES: Record<string, ImageSourcePropType> = {
  "toned-avatar-01": require("../../assets/toned-10-profile-avatars/toned-avatar-01.png"),
  "toned-avatar-02": require("../../assets/toned-10-profile-avatars/toned-avatar-02.png"),
  "toned-avatar-03": require("../../assets/toned-10-profile-avatars/toned-avatar-03.png"),
  "toned-avatar-04": require("../../assets/toned-10-profile-avatars/toned-avatar-04.png"),
  "toned-avatar-05": require("../../assets/toned-10-profile-avatars/toned-avatar-05.png"),
  "toned-avatar-06": require("../../assets/toned-10-profile-avatars/toned-avatar-06.png"),
  "toned-avatar-07": require("../../assets/toned-10-profile-avatars/toned-avatar-07.png"),
  "toned-avatar-08": require("../../assets/toned-10-profile-avatars/toned-avatar-08.png"),
  "toned-avatar-09": require("../../assets/toned-10-profile-avatars/toned-avatar-09.png"),
  "toned-avatar-10": require("../../assets/toned-10-profile-avatars/toned-avatar-10.png"),
  "toned-avatar-11": require("../../assets/toned-10-profile-avatars/toned-avatar-11.jpg"),
  "toned-avatar-12": require("../../assets/toned-10-profile-avatars/toned-avatar-12.jpg"),
  "toned-avatar-13": require("../../assets/toned-10-profile-avatars/toned-avatar-13.jpg"),
  "toned-avatar-14": require("../../assets/toned-10-profile-avatars/toned-avatar-14.jpg"),
  "toned-avatar-15": require("../../assets/toned-10-profile-avatars/toned-avatar-15.jpg"),
  "toned-avatar-16": require("../../assets/toned-10-profile-avatars/toned-avatar-16.jpg"),
  "toned-avatar-17": require("../../assets/toned-10-profile-avatars/toned-avatar-17.jpg"),
  "toned-avatar-18": require("../../assets/toned-10-profile-avatars/toned-avatar-18.jpg"),
  "toned-avatar-19": require("../../assets/toned-10-profile-avatars/toned-avatar-19.jpg"),
  "toned-avatar-20": require("../../assets/toned-10-profile-avatars/toned-avatar-20.jpg"),
  "toned-avatar-21": require("../../assets/toned-10-profile-avatars/toned-avatar-21.jpg"),
  "toned-avatar-22": require("../../assets/toned-10-profile-avatars/toned-avatar-22.jpg"),
};

export const BUNDLED_AVATAR_OPTIONS: ProfileAvatarOption[] = Object.keys(
  BUNDLED_SOURCES,
)
  .sort()
  .map((id) => ({
    id,
    url: `/profile/avatars/${id}`,
  }));

export function mergeAvatarCatalogues(
  fromApi: ProfileAvatarOption[],
): ProfileAvatarOption[] {
  const byId = new Map<string, ProfileAvatarOption>();
  for (const item of BUNDLED_AVATAR_OPTIONS) {
    byId.set(item.id, item);
  }
  for (const item of fromApi) {
    if (item?.id) byId.set(item.id, item);
  }
  return [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
}

export function avatarImageSource(avatarId: string): ImageSourcePropType {
  return BUNDLED_SOURCES[avatarId] ?? { uri: avatarImageUrl(avatarId) };
}
