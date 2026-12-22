import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import {
  CompleteOnboardingInput,
  EMPTY_PROFILE,
  SignInInput,
  UserProfile,
} from "../types/profile";
import { normalizeUsername } from "../utils/username";
import {
  getProfile as apiGetProfile,
  listAvatars as apiListAvatars,
  updateProfile as apiUpdateProfile,
} from "../api/profile";
import type {
  ProfileAvatarOption,
  ProfileResponse,
  ProfileUpdateRequest,
} from "../api/types/profile";
import {
  ExperienceLevelId,
  GenderId,
  SessionLengthId,
  TrainingGoalId,
  TrainLocationId,
  WorkoutFrequencyId,
} from "../constants/onboarding";
import type { HeightUnit, WeightUnit } from "../types/profile";
import { useBuddyStore } from "./buddyStore";
import { useWorkoutStore } from "./workoutStore";
import {
  BUNDLED_AVATAR_OPTIONS,
  isBundledAvatarId,
  mergeAvatarCatalogues,
} from "../data/profileAvatars";
import { applyCloudBuddyPrefs } from "../notifications/preferences";
import type { PreferencesResponse } from "../api/preferences";
import { SYNC_MERGED_USER_KEY, SYNC_SKIP_LOCAL_UPLOAD_KEY } from "../constants/sync";

export const PROFILE_STORAGE_KEY = "toned_user_profile";
const AVATARS_CACHE_KEY = "toned_profile_avatars";

type ProfileStore = {
  profile: UserProfile | null;
  loaded: boolean;
  isSignedIn: boolean;
  avatars: ProfileAvatarOption[];
  loadProfile: () => Promise<void>;
  loadAvatars: () => Promise<void>;
  signIn: (input: SignInInput) => Promise<void>;
  completeOnboarding: (input: CompleteOnboardingInput) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  pullCloudProfile: () => Promise<void>;
  applySyncedPreferences: (prefs: PreferencesResponse) => Promise<void>;
  signOut: () => Promise<void>;
};

function isSignedInUser(): boolean {
  return useProfileStore.getState().isSignedIn;
}

async function persist(profile: UserProfile | null) {
  if (!profile) {
    await AsyncStorage.removeItem(PROFILE_STORAGE_KEY);
    return;
  }
  await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
}

function fromApiProfile(api: ProfileResponse, current: UserProfile): UserProfile {
  return {
    ...current,
    name: api.name || current.name,
    username: api.username?.trim() || current.username,
    age: api.age ?? "",
    gender: (api.gender as GenderId | null) ?? null,
    goals: Array.isArray(api.goals) ? (api.goals as TrainingGoalId[]) : [],
    frequency: (api.frequency as WorkoutFrequencyId | null) ?? null,
    experience: (api.experience as ExperienceLevelId | null) ?? null,
    sessionLength: (api.session_length as SessionLengthId | null) ?? null,
    limitations: api.limitations ?? "",
    height: api.height ?? "",
    heightUnit: (api.height_unit as HeightUnit) ?? "cm",
    weight: api.weight ?? "",
    weightUnit: (api.weight_unit as WeightUnit) ?? "kg",
    bodyGoal: api.body_goal ?? "",
    bodyGoalDate: api.body_goal_date ?? "",
    trainLocation: (api.train_location as TrainLocationId | null) ?? null,
    favouriteExercises: Array.isArray(api.favourite_exercises)
      ? api.favourite_exercises
      : [],
    avatarId: isBundledAvatarId(api.avatar_id) ? api.avatar_id : null,
  };
}

function toApiProfile(profile: UserProfile): ProfileUpdateRequest {
  return {
    name: profile.name,
    username: profile.username || undefined,
    age: profile.age,
    gender: profile.gender,
    goals: profile.goals,
    frequency: profile.frequency,
    experience: profile.experience,
    session_length: profile.sessionLength,
    limitations: profile.limitations,
    height: profile.height,
    height_unit: profile.heightUnit,
    weight: profile.weight,
    weight_unit: profile.weightUnit,
    body_goal: profile.bodyGoal,
    body_goal_date: profile.bodyGoalDate,
    train_location: profile.trainLocation,
    favourite_exercises: profile.favouriteExercises,
    avatar_id: isBundledAvatarId(profile.avatarId) ? profile.avatarId : null,
  };
}

function pushProfile(profile: UserProfile) {
  if (!isSignedInUser()) return;
  void apiUpdateProfile(toApiProfile(profile)).catch(() => {});
}

function hydrateLocal(parsed: Partial<UserProfile>): UserProfile {
  return {
    ...EMPTY_PROFILE,
    ...parsed,
    goals: Array.isArray(parsed.goals) ? parsed.goals : [],
    favouriteExercises: Array.isArray(parsed.favouriteExercises)
      ? parsed.favouriteExercises
      : [],
    username: parsed.username?.trim() ?? "",
    avatarId: isBundledAvatarId(parsed.avatarId) ? parsed.avatarId : null,
  };
}

export const useProfileStore = create<ProfileStore>((set, get) => ({
  profile: null,
  loaded: false,
  isSignedIn: false,
  avatars: BUNDLED_AVATAR_OPTIONS,

  loadProfile: async () => {
    try {
      const raw = await AsyncStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) {
        set({ profile: null, isSignedIn: false, loaded: true });
        return;
      }
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      set({
        profile: hydrateLocal(parsed),
        isSignedIn: Boolean(parsed?.email),
        loaded: true,
      });
    } catch {
      set({ profile: null, isSignedIn: false, loaded: true });
    }
  },

  loadAvatars: async () => {
    set({ avatars: mergeAvatarCatalogues(get().avatars) });
    try {
      const cached = await AsyncStorage.getItem(AVATARS_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as ProfileAvatarOption[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          set({ avatars: mergeAvatarCatalogues(parsed) });
        }
      }
    } catch {
      // keep current
    }
    try {
      const result = await apiListAvatars();
      const avatars = mergeAvatarCatalogues(result.avatars ?? []);
      set({ avatars });
      await AsyncStorage.setItem(AVATARS_CACHE_KEY, JSON.stringify(avatars));
    } catch {
      set({ avatars: mergeAvatarCatalogues(get().avatars) });
    }
  },

  signIn: async ({ email, name, username, id }) => {
    const trimmedEmail = email.trim();
    const existing = get().profile;
    const next: UserProfile = {
      ...EMPTY_PROFILE,
      ...(existing?.email === trimmedEmail ? existing : {}),
      email: trimmedEmail,
      id: id ?? (existing?.email === trimmedEmail ? existing.id : null),
      name: name?.trim() || existing?.name || "",
      username:
        normalizeUsername(username ?? "") || existing?.username || "",
    };
    set({ profile: next, isSignedIn: true, loaded: true });
    await persist(next);
  },

  completeOnboarding: async (input) => {
    const existing = get().profile;
    const next: UserProfile = {
      ...EMPTY_PROFILE,
      id: existing?.id ?? null,
      avatarId: existing?.avatarId ?? null,
      email: input.email.trim(),
      username: existing?.username ?? "",
      name: input.name.trim(),
      age: input.age?.trim() ?? "",
      goals: input.goals,
      frequency: input.frequency ?? null,
      experience: input.experience ?? null,
      limitations: input.limitations?.trim() ?? "",
    };
    set({ profile: next, isSignedIn: true, loaded: true });
    await persist(next);
    pushProfile(next);
  },

  updateProfile: async (patch) => {
    const current = get().profile;
    if (!current) return;
    const next = { ...current, ...patch };
    set({ profile: next, isSignedIn: true });
    await persist(next);
    pushProfile(next);
  },

  pullCloudProfile: async () => {
    if (!get().isSignedIn) return;
    try {
      const cloud = await apiGetProfile();
      const current = get().profile;
      if (!current) return;
      if (cloud.updated_at) {
        const next = fromApiProfile(cloud, current);
        set({ profile: next });
        await persist(next);
        return;
      }
      if (current.name.trim()) {
        pushProfile(current);
      }
    } catch {
      // keep local
    }
  },

  applySyncedPreferences: async (prefs) => {
    await applyCloudBuddyPrefs(prefs);
    const current = get().profile;
    if (!current) return;
    const weightUnit: WeightUnit = prefs.weight_unit === "lb" ? "lbs" : "kg";
    if (current.weightUnit === weightUnit) return;
    const next = { ...current, weightUnit };
    set({ profile: next });
    await persist(next);
  },

  signOut: async () => {
    set({ profile: null, isSignedIn: false, loaded: true });
    await persist(null);
    await AsyncStorage.multiRemove([
      SYNC_MERGED_USER_KEY,
      SYNC_SKIP_LOCAL_UPLOAD_KEY,
    ]).catch(() => {});
    useWorkoutStore.getState().clearActiveSession();
    useBuddyStore.getState().reset();
  },
}));
