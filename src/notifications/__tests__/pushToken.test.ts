import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { syncBuddyPushToken } from "../pushToken";

const mockGetExpoPushTokenAsync = jest.fn(async () => ({
  data: "ExponentPushToken[test]",
}));
const mockRegisterBuddyPushToken = jest.fn(async () => undefined);
let mockExpoGo = false;

jest.mock("expo-notifications", () => ({
  getExpoPushTokenAsync: (...args: unknown[]) =>
    mockGetExpoPushTokenAsync(...args),
}));

jest.mock("expo-constants", () => ({
  expoConfig: { extra: { eas: { projectId: "project-id" } } },
}));

jest.mock("expo", () => ({
  isRunningInExpoGo: () => mockExpoGo,
}));

jest.mock("../../api/buddy", () => ({
  registerBuddyPushToken: (...args: unknown[]) =>
    mockRegisterBuddyPushToken(...args),
  unregisterBuddyPushToken: jest.fn(),
}));

describe("syncBuddyPushToken", () => {
  beforeEach(() => {
    mockExpoGo = false;
    mockGetExpoPushTokenAsync.mockClear();
    mockRegisterBuddyPushToken.mockClear();
  });

  it("does not request a remote push token in Expo Go", async () => {
    mockExpoGo = true;
    await syncBuddyPushToken();
    expect(mockGetExpoPushTokenAsync).not.toHaveBeenCalled();
    expect(mockRegisterBuddyPushToken).not.toHaveBeenCalled();
  });

  it("registers a remote push token outside Expo Go", async () => {
    await syncBuddyPushToken();
    expect(mockGetExpoPushTokenAsync).toHaveBeenCalledWith({
      projectId: "project-id",
    });
    expect(mockRegisterBuddyPushToken).toHaveBeenCalledWith(
      "ExponentPushToken[test]",
    );
  });
});
