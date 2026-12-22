import { beforeEach, describe, expect, it } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  CURRENT_GET_STARTED_TOUR_VERSION,
  GET_STARTED_TOUR_KEY,
  markGetStartedTourSeen,
  shouldShowGetStartedTour,
} from "../getStartedTour";

describe("get started tour persistence", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("shows the tour when no version has been saved", async () => {
    await expect(shouldShowGetStartedTour()).resolves.toBe(true);
  });

  it("hides the tour after the current version is marked seen", async () => {
    await markGetStartedTourSeen();
    await expect(shouldShowGetStartedTour()).resolves.toBe(false);
    await expect(AsyncStorage.getItem(GET_STARTED_TOUR_KEY)).resolves.toBe(
      CURRENT_GET_STARTED_TOUR_VERSION,
    );
  });
});
