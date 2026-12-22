import AsyncStorage from "@react-native-async-storage/async-storage";

export const GET_STARTED_TOUR_KEY = "toned_get_started_tour";

/** Bump when the first-run tour should show again. */
export const CURRENT_GET_STARTED_TOUR_VERSION = "1";

export async function shouldShowGetStartedTour(): Promise<boolean> {
  try {
    const seen = await AsyncStorage.getItem(GET_STARTED_TOUR_KEY);
    return seen !== CURRENT_GET_STARTED_TOUR_VERSION;
  } catch {
    return true;
  }
}

export async function markGetStartedTourSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(
      GET_STARTED_TOUR_KEY,
      CURRENT_GET_STARTED_TOUR_VERSION,
    );
  } catch (e) {
    console.error("Failed to persist get started tour", e);
  }
}
