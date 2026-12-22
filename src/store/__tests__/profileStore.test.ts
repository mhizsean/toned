import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  PROFILE_STORAGE_KEY,
  useProfileStore,
} from "../profileStore";
import { useWorkoutStore } from "../workoutStore";
import {
  getProfile as apiGetProfile,
  listAvatars as apiListAvatars,
  updateProfile as apiUpdateProfile,
} from "../../api/profile";
import type { ProfileResponse } from "../../api/types/profile";

jest.mock("../../api/profile", () => ({
  getProfile: jest.fn(),
  updateProfile: jest.fn(),
  listAvatars: jest.fn(),
}));

function emptyCloudProfile(
  overrides: Partial<ProfileResponse> = {},
): ProfileResponse {
  return {
    name: "",
    age: "",
    gender: null,
    goals: [],
    frequency: null,
    experience: null,
    session_length: null,
    limitations: "",
    height: "",
    height_unit: "cm",
    weight: "",
    weight_unit: "kg",
    body_goal: "",
    body_goal_date: "",
    train_location: null,
    favourite_exercises: [],
    avatar_id: null,
    updated_at: null,
    ...overrides,
  };
}

function resetStore() {
  useProfileStore.setState({
    profile: null,
    loaded: false,
    isSignedIn: false,
    avatars: [],
  });
}

function flushPromises() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("profileStore", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetStore();
    jest.mocked(apiGetProfile).mockReset();
    jest.mocked(apiUpdateProfile).mockReset();
    jest.mocked(apiListAvatars).mockReset();
    jest.mocked(apiGetProfile).mockResolvedValue(emptyCloudProfile());
    jest.mocked(apiUpdateProfile).mockResolvedValue(
      emptyCloudProfile({ updated_at: "2026-08-27T00:00:00Z" }),
    );
    jest.mocked(apiListAvatars).mockResolvedValue({
      avatars: [
        { id: "toned-avatar-11", url: "/profile/avatars/toned-avatar-11" },
      ],
    });
  });

  it("starts signed out", () => {
    expect(useProfileStore.getState().isSignedIn).toBe(false);
    expect(useProfileStore.getState().profile).toBeNull();
  });

  it("signs in with email and username", async () => {
    await useProfileStore.getState().signIn({
      email: "sean@example.com",
      username: "seanseun",
      id: "user-1",
    });

    const { profile, isSignedIn } = useProfileStore.getState();
    expect(isSignedIn).toBe(true);
    expect(profile?.email).toBe("sean@example.com");
    expect(profile?.id).toBe("user-1");
    expect(profile?.username).toBe("seanseun");
    expect(profile?.name).toBe("");

    const stored = await AsyncStorage.getItem(PROFILE_STORAGE_KEY);
    expect(stored).toContain("sean@example.com");
  });

  it("completes onboarding and persists the full profile", async () => {
    await useProfileStore.getState().completeOnboarding({
      email: "you@example.com",
      name: "Sam",
      age: "28",
      goals: ["tone-up", "build-muscle"],
      frequency: "3-4x",
      experience: "intermediate",
      limitations: "Knee issues",
    });

    const { profile, isSignedIn } = useProfileStore.getState();
    expect(isSignedIn).toBe(true);
    expect(profile).toEqual({
      id: null,
      name: "Sam",
      username: "",
      email: "you@example.com",
      age: "28",
      gender: null,
      goals: ["tone-up", "build-muscle"],
      frequency: "3-4x",
      experience: "intermediate",
      sessionLength: null,
      limitations: "Knee issues",
      height: "",
      heightUnit: "cm",
      weight: "",
      weightUnit: "kg",
      bodyGoal: "",
      bodyGoalDate: "",
      trainLocation: null,
      favouriteExercises: [],
      avatarId: null,
    });
  });

  it("loads a persisted profile", async () => {
    await AsyncStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify({
        name: "Sam",
        email: "you@example.com",
        age: "28",
        goals: ["tone-up"],
        frequency: null,
        experience: null,
        limitations: "",
      }),
    );

    await useProfileStore.getState().loadProfile();

    expect(useProfileStore.getState().isSignedIn).toBe(true);
    expect(useProfileStore.getState().profile?.name).toBe("Sam");
  });

  it("signs out and clears storage", async () => {
    await useProfileStore.getState().signIn({ email: "you@example.com" });
    useWorkoutStore.setState({
      activeSession: {
        id: "live",
        date: "2026-12-22T10:00:00.000Z",
        exercises: [{ name: "Squat", sets: [] }],
        timerStatus: "paused",
      },
      sessionSheetOpen: false,
    });
    await useProfileStore.getState().signOut();

    expect(useProfileStore.getState().isSignedIn).toBe(false);
    expect(useProfileStore.getState().profile).toBeNull();
    expect(useWorkoutStore.getState().activeSession).toBeNull();
    await expect(AsyncStorage.getItem(PROFILE_STORAGE_KEY)).resolves.toBeNull();
  });

  it("loads avatars from the backend catalogue", async () => {
    jest.mocked(apiListAvatars).mockResolvedValue({
      avatars: [
        { id: "toned-avatar-11", url: "/profile/avatars/toned-avatar-11" },
        { id: "toned-avatar-01", url: "/profile/avatars/toned-avatar-01" },
        { id: "toned-avatar-02", url: "/profile/avatars/toned-avatar-02" },
        { id: "toned-avatar-99", url: "/profile/avatars/toned-avatar-99" },
      ],
    });
    await useProfileStore.getState().loadAvatars();

    const ids = useProfileStore.getState().avatars.map((avatar) => avatar.id);
    expect(ids).toEqual(
      expect.arrayContaining(["toned-avatar-11", "toned-avatar-20"]),
    );
    expect(ids).not.toContain("toned-avatar-01");
    expect(ids).not.toContain("toned-avatar-02");
    expect(ids).not.toContain("toned-avatar-99");
    expect(ids).toHaveLength(8);
  });

  it("pushes profile edits including avatar to the API", async () => {
    await useProfileStore.getState().signIn({
      email: "sean@example.com",
      id: "user-1",
    });
    await useProfileStore.getState().updateProfile({
      avatarId: "toned-avatar-11",
    });
    await flushPromises();

    expect(useProfileStore.getState().profile?.avatarId).toBe("toned-avatar-11");
    expect(apiUpdateProfile).toHaveBeenCalledWith(
      expect.objectContaining({ avatar_id: "toned-avatar-11" }),
    );
  });

  it("pulls cloud profile fields onto the local store", async () => {
    await useProfileStore.getState().signIn({
      email: "sean@example.com",
      id: "user-1",
    });
    jest.mocked(apiGetProfile).mockResolvedValue(
      emptyCloudProfile({
        name: "Sam",
        age: "28",
        avatar_id: "toned-avatar-11",
        updated_at: "2026-08-27T00:00:00Z",
      }),
    );

    await useProfileStore.getState().pullCloudProfile();

    expect(useProfileStore.getState().profile?.name).toBe("Sam");
    expect(useProfileStore.getState().profile?.age).toBe("28");
    expect(useProfileStore.getState().profile?.avatarId).toBe("toned-avatar-11");
  });
});
