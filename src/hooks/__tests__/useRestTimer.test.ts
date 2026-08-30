import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";
import { Vibration } from "react-native";
import { useRestTimer } from "../useRestTimer";

jest.mock("../../notifications/sync", () => ({
  syncRestCompleteNotification: jest.fn(),
}));

describe("useRestTimer", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(Vibration, "vibrate").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("counts down and vibrates when rest finishes", () => {
    const { result } = renderHook(() => useRestTimer(3));

    act(() => {
      result.current.start(3);
    });

    expect(result.current.active).toBe(true);
    expect(result.current.remainingSeconds).toBe(3);

    act(() => {
      jest.advanceTimersByTime(3100);
    });

    expect(result.current.active).toBe(false);
    expect(Vibration.vibrate).toHaveBeenCalled();
  });

  it("can skip rest early", () => {
    const { result } = renderHook(() => useRestTimer(90));

    act(() => {
      result.current.start();
    });
    act(() => {
      result.current.skip();
    });

    expect(result.current.active).toBe(false);
    expect(result.current.remainingSeconds).toBe(0);
  });

  it("can add fifteen seconds of rest", () => {
    const { result } = renderHook(() => useRestTimer(10));

    act(() => {
      result.current.start(10);
    });
    act(() => {
      result.current.addSeconds(15);
    });

    expect(result.current.remainingSeconds).toBeGreaterThanOrEqual(24);
  });
});
