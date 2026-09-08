import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { checkUsernameAvailable } from "../../api/auth";
import {
  useUsernameAvailability,
  USERNAME_CHECK_DEBOUNCE_MS,
} from "../useUsernameAvailability";

jest.mock("../../api/auth", () => ({
  checkUsernameAvailable: jest.fn(),
}));

const mockCheck = jest.mocked(checkUsernameAvailable);

describe("useUsernameAvailability", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockCheck.mockReset();
    mockCheck.mockResolvedValue({ available: true, reason: null });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("stays idle until the username is valid", () => {
    const { result } = renderHook(() => useUsernameAvailability("ab"));
    expect(result.current.status).toBe("idle");
    expect(mockCheck).not.toHaveBeenCalled();
  });

  it("treats the current handle as available without a request", () => {
    const { result } = renderHook(() =>
      useUsernameAvailability("seanseun", { currentUsername: "SeanSeun" }),
    );
    expect(result.current.status).toBe("available");
    expect(mockCheck).not.toHaveBeenCalled();
  });

  it("debounces and reports a free username", async () => {
    const { result } = renderHook(() => useUsernameAvailability("open_handle"));

    expect(result.current.status).toBe("checking");

    await act(async () => {
      jest.advanceTimersByTime(USERNAME_CHECK_DEBOUNCE_MS);
    });

    await waitFor(() => {
      expect(result.current.status).toBe("available");
    });
    expect(mockCheck).toHaveBeenCalledWith("open_handle", expect.any(AbortSignal));
  });

  it("reports a taken username", async () => {
    mockCheck.mockResolvedValue({
      available: false,
      reason: "That username is taken",
    });
    const { result } = renderHook(() => useUsernameAvailability("lifted"));

    await act(async () => {
      jest.advanceTimersByTime(USERNAME_CHECK_DEBOUNCE_MS);
    });

    await waitFor(() => {
      expect(result.current).toEqual({
        status: "taken",
        reason: "That username is taken",
      });
    });
  });
});
