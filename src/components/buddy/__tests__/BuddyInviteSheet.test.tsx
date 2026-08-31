import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { BuddyInviteTarget } from "../../../api/buddy";
import { searchBuddies } from "../../../api/buddy";
import { ApiError } from "../../../api/errors";
import { ThemeProvider } from "../../../context/ThemeContext";
import { MOCK_BUDDY_USERS } from "../../../data/buddyDirectory";
import type { BuddyPerson } from "../../../types/buddy";
import BuddyInviteSheet from "../BuddyInviteSheet";

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: ({ name }: { name: string }) =>
      React.createElement(Text, null, name),
  };
});

jest.mock("../../../api/buddy", () => ({
  searchBuddies: jest.fn(async () => ({ users: [] })),
}));

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function asSearchHit(user: (typeof MOCK_BUDDY_USERS)[number]): BuddyPerson {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    avatarId: user.avatarId ?? null,
    goals: user.goals,
    experience: user.experience,
    frequency: user.frequency,
    invitedYou: user.invitedYou,
  };
}

function renderSheet(
  props: Partial<React.ComponentProps<typeof BuddyInviteSheet>> = {},
) {
  const onClose = props.onClose ?? jest.fn();
  const onInvite =
    props.onInvite ??
    (jest.fn(async (_target: BuddyInviteTarget) => undefined) as (
      target: BuddyInviteTarget,
    ) => Promise<void>);
  return {
    onClose,
    onInvite,
    ...render(
      <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
        <ThemeProvider>
          <BuddyInviteSheet
            visible
            mode="search"
            currentUser={{ email: "sean@example.com", username: "seanseun" }}
            onClose={onClose}
            onInvite={onInvite}
            {...props}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    ),
  };
}

describe("BuddyInviteSheet search", () => {
  beforeEach(() => {
    jest.mocked(searchBuddies).mockReset();
    jest.mocked(searchBuddies).mockResolvedValue({ users: [] });
  });

  it("does not search until the user types", () => {
    renderSheet();

    expect(screen.getByText("Type a name, username, or email")).toBeTruthy();
    expect(searchBuddies).not.toHaveBeenCalled();
  });

  it("searches by username and hides email", async () => {
    const dave = asSearchHit(MOCK_BUDDY_USERS[0]);
    jest.mocked(searchBuddies).mockResolvedValue({ users: [dave] });
    const { onInvite } = renderSheet();

    fireEvent.changeText(screen.getByTestId("buddy-search-input-input"), "dave");

    await waitFor(() => {
      expect(searchBuddies).toHaveBeenCalledWith("dave");
      expect(screen.getByTestId("buddy-result-dave")).toBeTruthy();
    });

    expect(screen.getByText("@davefitness")).toBeTruthy();
    expect(screen.queryByText("dave@example.com")).toBeNull();

    fireEvent.press(screen.getByTestId("buddy-result-dave"));
    await waitFor(() => {
      expect(onInvite).toHaveBeenCalledWith({ username: "davefitness" });
    });
  });

  it("looks up an exact email without showing it", async () => {
    jest.mocked(searchBuddies).mockResolvedValue({
      users: [asSearchHit(MOCK_BUDDY_USERS[1])],
    });
    renderSheet();

    fireEvent.changeText(
      screen.getByTestId("buddy-search-input-input"),
      "rita@example.com",
    );

    await waitFor(() => {
      expect(searchBuddies).toHaveBeenCalledWith("rita@example.com");
      expect(screen.getByTestId("buddy-result-rita")).toBeTruthy();
    });

    expect(screen.getByText("@rita")).toBeTruthy();
    expect(screen.queryByText("rita@example.com")).toBeNull();
  });

  it("shows an API error", async () => {
    jest.mocked(searchBuddies).mockRejectedValue(
      new ApiError(500, "Search is down"),
    );
    renderSheet();

    fireEvent.changeText(screen.getByTestId("buddy-search-input-input"), "rita");

    await waitFor(() => {
      expect(screen.getByTestId("buddy-search-error")).toHaveTextContent(
        "Search is down",
      );
    });
  });
});
