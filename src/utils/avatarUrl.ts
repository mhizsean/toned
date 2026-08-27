import { getApiBaseUrl } from "../api/config";

export function avatarImageUrl(avatarId: string): string {
  return `${getApiBaseUrl()}/profile/avatars/${encodeURIComponent(avatarId)}`;
}
