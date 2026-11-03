import { useBuddyStore } from "../store/buddyStore";
import { useProfileStore } from "../store/profileStore";
import { useSessionTemplateStore } from "../store/sessionTemplateStore";
import { useWeightLogStore } from "../store/weightLogStore";
import { useWorkoutStore } from "../store/workoutStore";
import { ensureRemoteCatalogue } from "./exerciseCatalogue";
import { pullSignedInCloudData } from "./sessionHydration";

/** Home / Plan / Sessions: local stores + cloud when signed in. */
export async function refreshTrainingData() {
  const workout = useWorkoutStore.getState();
  const profile = useProfileStore.getState();
  const templates = useSessionTemplateStore.getState();

  await Promise.all([
    workout.loadSessions(),
    workout.loadSchedule(),
    workout.loadLibrary(),
    workout.loadCustomExercises(),
    workout.loadActiveSession(),
    workout.loadFinishedForToday(),
    templates.loadTemplates(),
    profile.loadProfile(),
  ]);

  if (profile.isSignedIn) {
    await pullSignedInCloudData();
  }
}

export async function refreshHomeScreen() {
  await refreshTrainingData();
}

export async function refreshPlanScreen() {
  const workout = useWorkoutStore.getState();
  await Promise.all([
    workout.loadSchedule(),
    workout.loadLibrary(),
    workout.loadCustomExercises(),
    workout.loadSessions(),
    ensureRemoteCatalogue(),
  ]);
  if (useProfileStore.getState().isSignedIn) {
    await pullSignedInCloudData();
  }
}

export async function refreshSessionsScreen() {
  await useSessionTemplateStore.getState().loadTemplates();
  if (useProfileStore.getState().isSignedIn) {
    await useSessionTemplateStore.getState().pullCloudTemplates();
  }
}

export async function refreshBuddyScreen() {
  if (!useProfileStore.getState().isSignedIn) return;
  await useBuddyStore.getState().refresh();
}

export async function refreshHistoryScreen() {
  await useWorkoutStore.getState().loadSessions();
  if (useProfileStore.getState().isSignedIn) {
    await useWorkoutStore.getState().pullCloudWorkouts();
  }
}

export async function refreshRecordsScreen() {
  await Promise.all([
    useWorkoutStore.getState().loadSessions(),
    useWeightLogStore.getState().loadWeightLog(),
    useProfileStore.getState().loadProfile(),
  ]);
  if (useProfileStore.getState().isSignedIn) {
    await Promise.all([
      useWorkoutStore.getState().pullCloudWorkouts(),
      useProfileStore.getState().pullCloudProfile(),
    ]);
  }
}

export async function refreshProfileScreen() {
  await useProfileStore.getState().loadProfile();
  if (useProfileStore.getState().isSignedIn) {
    await useProfileStore.getState().pullCloudProfile();
  }
}

export async function refreshLibraryCatalogue() {
  await Promise.all([
    ensureRemoteCatalogue(),
    useWorkoutStore.getState().loadLibrary(),
    useWorkoutStore.getState().loadCustomExercises(),
  ]);
}
