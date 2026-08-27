import { describe, expect, it, jest, afterEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react-native";
import AvatarPickerSheet from "../AvatarPickerSheet";
import { ThemeProvider } from "../../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useProfileStore } from "../../../store/profileStore";

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

jest.mock("../../../api/profile", () => ({
  listAvatars: jest.fn(async () => ({
    avatars: [
      { id: "toned-avatar-01", url: "/profile/avatars/toned-avatar-01" },
    ],
  })),
  getProfile: jest.fn(),
  updateProfile: jest.fn(),
}));

function renderSheet(
  props: Partial<React.ComponentProps<typeof AvatarPickerSheet>> = {},
) {
  const onClose = props.onClose ?? jest.fn();
  const onSelect = props.onSelect ?? jest.fn();
  return {
    onClose,
    onSelect,
    ...render(
      <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
        <ThemeProvider>
          <AvatarPickerSheet
            visible
            selectedId={null}
            onClose={onClose}
            onSelect={onSelect}
            {...props}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    ),
  };
}

describe("AvatarPickerSheet", () => {
  afterEach(() => {
    cleanup();
    useProfileStore.setState({ avatars: [] });
  });

  it("lists catalogue portraits and reports a selection", () => {
    useProfileStore.setState({
      avatars: [
        { id: "toned-avatar-01", url: "/profile/avatars/toned-avatar-01" },
      ],
    });
    const { onSelect } = renderSheet();

    fireEvent.press(screen.getByTestId("avatar-picker-toned-avatar-01"));
    expect(onSelect).toHaveBeenCalledWith("toned-avatar-01");
  });

  it("can revert to initials", () => {
    useProfileStore.setState({
      avatars: [
        { id: "toned-avatar-01", url: "/profile/avatars/toned-avatar-01" },
      ],
    });
    const { onSelect } = renderSheet({ selectedId: "toned-avatar-01" });

    fireEvent.press(screen.getByTestId("avatar-picker-initials"));
    expect(onSelect).toHaveBeenCalledWith(null);
  });
});
