import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { Vibration } from "react-native";
import {
  DEFAULT_REST_SECONDS,
  formatRestCountdown,
  getRestRemainingSeconds,
  signalRestComplete,
} from "../restTimer";

describe("restTimer", () => {
  it("defaults to 90 seconds", () => {
    expect(DEFAULT_REST_SECONDS).toBe(90);
  });

  it("computes remaining seconds from an end timestamp", () => {
    expect(getRestRemainingSeconds(10_000, 0)).toBe(10);
    expect(getRestRemainingSeconds(10_000, 10_500)).toBe(0);
    expect(getRestRemainingSeconds(10_000, 9_200)).toBe(1);
  });

  it("formats countdown labels", () => {
    expect(formatRestCountdown(90)).toBe("1:30");
    expect(formatRestCountdown(65)).toBe("1:05");
    expect(formatRestCountdown(9)).toBe("9s");
    expect(formatRestCountdown(0)).toBe("0s");
  });

  describe("signalRestComplete", () => {
    const vibrateSpy = jest.spyOn(Vibration, "vibrate").mockImplementation(() => {});

    beforeEach(() => {
      vibrateSpy.mockClear();
    });

    afterEach(() => {
      vibrateSpy.mockReset();
    });

    it("triggers a vibration pattern", () => {
      signalRestComplete();
      expect(vibrateSpy).toHaveBeenCalled();
    });
  });
});
