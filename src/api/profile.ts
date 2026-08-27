import { apiRequest } from "./client";
import type {
  AvatarListResponse,
  ProfileResponse,
  ProfileUpdateRequest,
} from "./types/profile";

export async function getProfile(): Promise<ProfileResponse> {
  return apiRequest<ProfileResponse>("/profile");
}

export async function updateProfile(
  body: ProfileUpdateRequest,
): Promise<ProfileResponse> {
  return apiRequest<ProfileResponse>("/profile", {
    method: "PATCH",
    body,
  });
}

export async function listAvatars(): Promise<AvatarListResponse> {
  return apiRequest<AvatarListResponse>("/profile/avatars", { auth: false });
}
