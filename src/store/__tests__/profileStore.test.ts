import { beforeEach, describe, expect, it } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  PROFILE_STORAGE_KEY,
  useProfileStore,
} from "../profileStore";

function resetStore() {
  useProfileStore.setState({
    profile: null,
    loaded: false,
    isSignedIn: false,
  });
}

describe("profileStore", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetStore();
  });

  it("starts signed out", () => {
    expect(useProfileStore.getState().isSignedIn).toBe(false);
    expect(useProfileStore.getState().profile).toBeNull();
  });

  it("signs in with email and derives a name", async () => {
    await useProfileStore.getState().signIn({
      email: "sean@example.com",
      id: "user-1",
    });

    const { profile, isSignedIn } = useProfileStore.getState();
    expect(isSignedIn).toBe(true);
    expect(profile?.email).toBe("sean@example.com");
    expect(profile?.id).toBe("user-1");
    expect(profile?.name).toBe("Sean");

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
    await useProfileStore.getState().signOut();

    expect(useProfileStore.getState().isSignedIn).toBe(false);
    expect(useProfileStore.getState().profile).toBeNull();
    await expect(AsyncStorage.getItem(PROFILE_STORAGE_KEY)).resolves.toBeNull();
  });
});
