import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import {
  CompleteOnboardingInput,
  EMPTY_PROFILE,
  SignInInput,
  UserProfile,
} from "../types/profile";
import { displayNameFromEmail } from "../utils/profile";

export const PROFILE_STORAGE_KEY = "toned_user_profile";

type ProfileStore = {
  profile: UserProfile | null;
  loaded: boolean;
  isSignedIn: boolean;
  loadProfile: () => Promise<void>;
  signIn: (input: SignInInput) => Promise<void>;
  completeOnboarding: (input: CompleteOnboardingInput) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  signOut: () => Promise<void>;
};

async function persist(profile: UserProfile | null) {
  if (!profile) {
    await AsyncStorage.removeItem(PROFILE_STORAGE_KEY);
    return;
  }
  await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
}

export const useProfileStore = create<ProfileStore>((set, get) => ({
  profile: null,
  loaded: false,
  isSignedIn: false,

  loadProfile: async () => {
    try {
      const raw = await AsyncStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) {
        set({ profile: null, isSignedIn: false, loaded: true });
        return;
      }
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      set({
        profile: {
          ...EMPTY_PROFILE,
          ...parsed,
          goals: Array.isArray(parsed.goals) ? parsed.goals : [],
          favouriteExercises: Array.isArray(parsed.favouriteExercises)
            ? parsed.favouriteExercises
            : [],
        },
        isSignedIn: Boolean(parsed?.email),
        loaded: true,
      });
    } catch {
      set({ profile: null, isSignedIn: false, loaded: true });
    }
  },

  signIn: async ({ email, name, id }) => {
    const trimmedEmail = email.trim();
    const existing = get().profile;
    const next: UserProfile = {
      ...EMPTY_PROFILE,
      ...(existing?.email === trimmedEmail ? existing : {}),
      email: trimmedEmail,
      id: id ?? (existing?.email === trimmedEmail ? existing.id : null),
      name: name?.trim() || existing?.name || displayNameFromEmail(trimmedEmail),
    };
    set({ profile: next, isSignedIn: true, loaded: true });
    await persist(next);
  },

  completeOnboarding: async (input) => {
    const existing = get().profile;
    const next: UserProfile = {
      ...EMPTY_PROFILE,
      id: existing?.id ?? null,
      email: input.email.trim(),
      name: input.name.trim(),
      age: input.age?.trim() ?? "",
      goals: input.goals,
      frequency: input.frequency ?? null,
      experience: input.experience ?? null,
      limitations: input.limitations?.trim() ?? "",
    };
    set({ profile: next, isSignedIn: true, loaded: true });
    await persist(next);
  },

  updateProfile: async (patch) => {
    const current = get().profile;
    if (!current) return;
    const next = { ...current, ...patch };
    set({ profile: next, isSignedIn: true });
    await persist(next);
  },

  signOut: async () => {
    set({ profile: null, isSignedIn: false, loaded: true });
    await persist(null);
  },
}));
