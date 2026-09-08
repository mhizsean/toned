import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { Alert } from "react-native";
import {
  confirmSyncLocalData,
  SYNC_LOCAL_DATA_MESSAGE,
  SYNC_LOCAL_DATA_TITLE,
} from "../alerts";

function getAlertButtons(mock: jest.Mock) {
  return mock.mock.calls[mock.mock.calls.length - 1][2] as Array<{
    text: string;
    onPress?: () => void;
  }>;
}

describe("confirmSyncLocalData", () => {
  beforeEach(() => {
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
  });

  it("asks whether to add device data to the account", async () => {
    const pending = confirmSyncLocalData();

    expect(Alert.alert).toHaveBeenCalledWith(
      SYNC_LOCAL_DATA_TITLE,
      SYNC_LOCAL_DATA_MESSAGE,
      expect.any(Array),
      expect.objectContaining({ cancelable: true }),
    );

    getAlertButtons(Alert.alert as jest.Mock)
      .find((button) => button.text === "Add to account")
      ?.onPress?.();

    await expect(pending).resolves.toBe(true);
  });

  it("resolves false when the user chooses not now", async () => {
    const pending = confirmSyncLocalData();
    getAlertButtons(Alert.alert as jest.Mock)
      .find((button) => button.text === "Not now")
      ?.onPress?.();
    await expect(pending).resolves.toBe(false);
  });
});
