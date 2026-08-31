import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  acceptBuddyInvite,
  blockBuddy,
  cancelBuddyInvite,
  createBuddyInvite,
  declineBuddyInvite,
  getBuddy,
  removeBuddy,
} from "../../api/buddy";
import { ApiError } from "../../api/errors";
import { MOCK_BUDDY_USERS } from "../../data/buddyDirectory";
import type { BuddyState } from "../../types/buddy";
import { INITIAL_BUDDY_STATE, useBuddyStore } from "../buddyStore";

jest.mock("../../api/buddy", () => ({
  getBuddy: jest.fn(),
  createBuddyInvite: jest.fn(),
  cancelBuddyInvite: jest.fn(),
  acceptBuddyInvite: jest.fn(),
  declineBuddyInvite: jest.fn(),
  removeBuddy: jest.fn(),
  blockBuddy: jest.fn(),
}));

const dave = MOCK_BUDDY_USERS[0];
const alex = MOCK_BUDDY_USERS[2];

function noneState(overrides: Partial<BuddyState> = {}): BuddyState {
  return {
    status: "none",
    person: null,
    inviteId: null,
    declinedNotice: false,
    ...overrides,
  };
}

function outgoingDave(): BuddyState {
  return {
    status: "outgoing",
    person: dave,
    inviteId: "inv-1",
    declinedNotice: false,
  };
}

function incomingAlex(): BuddyState {
  return {
    status: "incoming",
    person: alex,
    inviteId: "inv-2",
    declinedNotice: false,
  };
}

function activeAlex(): BuddyState {
  return {
    status: "active",
    person: alex,
    inviteId: null,
    declinedNotice: false,
  };
}

describe("buddyStore", () => {
  beforeEach(() => {
    useBuddyStore.getState().reset();
    jest.mocked(getBuddy).mockReset();
    jest.mocked(createBuddyInvite).mockReset();
    jest.mocked(cancelBuddyInvite).mockReset();
    jest.mocked(acceptBuddyInvite).mockReset();
    jest.mocked(declineBuddyInvite).mockReset();
    jest.mocked(removeBuddy).mockReset();
    jest.mocked(blockBuddy).mockReset();
  });

  it("hydrates from GET /buddy", async () => {
    jest.mocked(getBuddy).mockResolvedValue(outgoingDave());
    await useBuddyStore.getState().refresh();
    expect(useBuddyStore.getState()).toMatchObject({
      status: "outgoing",
      person: dave,
      inviteId: "inv-1",
      loaded: true,
    });
  });

  it("sends one outgoing invite at a time", async () => {
    jest.mocked(createBuddyInvite).mockResolvedValue(outgoingDave());
    expect(
      await useBuddyStore.getState().invite({ username: "davefitness" }),
    ).toBe(true);
    expect(createBuddyInvite).toHaveBeenCalledWith({ username: "davefitness" });
    expect(useBuddyStore.getState()).toMatchObject({
      status: "outgoing",
      person: dave,
      inviteId: "inv-1",
    });
    expect(await useBuddyStore.getState().invite({ username: "alex" })).toBe(
      false,
    );
    expect(createBuddyInvite).toHaveBeenCalledTimes(1);
  });

  it("surfaces invite API errors", async () => {
    jest
      .mocked(createBuddyInvite)
      .mockRejectedValue(new ApiError(404, "No user found"));
    await expect(
      useBuddyStore.getState().invite({ email: "nobody@example.com" }),
    ).rejects.toMatchObject({ status: 404, detail: "No user found" });
    expect(useBuddyStore.getState().status).toBe("none");
    expect(useBuddyStore.getState().busy).toBe(false);
  });

  it("cancels an outgoing invite", async () => {
    useBuddyStore.setState({ ...outgoingDave(), loaded: true });
    jest.mocked(cancelBuddyInvite).mockResolvedValue(noneState());
    await useBuddyStore.getState().cancelInvite();
    expect(cancelBuddyInvite).toHaveBeenCalledWith("inv-1");
    expect(useBuddyStore.getState()).toMatchObject({
      status: "none",
      person: null,
      inviteId: null,
    });
  });

  it("accepts an incoming invite", async () => {
    useBuddyStore.setState({ ...incomingAlex(), loaded: true });
    jest.mocked(acceptBuddyInvite).mockResolvedValue(activeAlex());
    await useBuddyStore.getState().acceptInvite();
    expect(acceptBuddyInvite).toHaveBeenCalledWith("inv-2");
    expect(useBuddyStore.getState().status).toBe("active");
    expect(await useBuddyStore.getState().invite({ username: "davefitness" })).toBe(
      false,
    );
  });

  it("declines an incoming invite", async () => {
    useBuddyStore.setState({ ...incomingAlex(), loaded: true });
    jest.mocked(declineBuddyInvite).mockResolvedValue(noneState());
    await useBuddyStore.getState().declineInvite();
    expect(declineBuddyInvite).toHaveBeenCalledWith("inv-2");
    expect(useBuddyStore.getState().status).toBe("none");
  });

  it("returns to empty after remove", async () => {
    useBuddyStore.setState({ ...activeAlex(), loaded: true });
    jest.mocked(removeBuddy).mockResolvedValue(noneState());
    await useBuddyStore.getState().removeBuddy();
    expect(removeBuddy).toHaveBeenCalled();
    expect(useBuddyStore.getState()).toMatchObject({
      ...INITIAL_BUDDY_STATE,
      loaded: true,
    });
  });

  it("blocks the current buddy", async () => {
    useBuddyStore.setState({ ...activeAlex(), loaded: true });
    jest.mocked(blockBuddy).mockResolvedValue(noneState());
    await useBuddyStore.getState().blockBuddy();
    expect(blockBuddy).toHaveBeenCalledWith(alex.id);
    expect(useBuddyStore.getState().status).toBe("none");
    expect(useBuddyStore.getState().person).toBeNull();
  });

  it("allows 3 nudges a day and no more", () => {
    useBuddyStore.setState({ ...activeAlex(), loaded: true });
    expect(useBuddyStore.getState().sendNudge()).toBe(true);
    expect(useBuddyStore.getState().sendNudge()).toBe(true);
    expect(useBuddyStore.getState().sendNudge()).toBe(true);
    expect(useBuddyStore.getState().sendNudge()).toBe(false);
    expect(useBuddyStore.getState().nudgesUsed).toBe(3);
    expect(useBuddyStore.getState().localActivity[0]?.title).toBe(
      "You nudged Alex",
    );
  });

  it("toggles a record reaction", () => {
    useBuddyStore.getState().reactToRecord("rec-1", "clap");
    useBuddyStore.getState().reactToRecord("rec-1", "fire");
    expect(useBuddyStore.getState().reactionsByRecordId["rec-1"]).toEqual([
      "clap",
      "fire",
    ]);
    useBuddyStore.getState().reactToRecord("rec-1", "clap");
    expect(useBuddyStore.getState().reactionsByRecordId["rec-1"]).toEqual([
      "fire",
    ]);
  });

  it("shows a declined notice from GET /buddy", async () => {
    jest.mocked(getBuddy).mockResolvedValue(noneState({ declinedNotice: true }));
    await useBuddyStore.getState().refresh();
    expect(useBuddyStore.getState()).toMatchObject({
      status: "none",
      person: null,
      declinedNotice: true,
    });
    useBuddyStore.getState().dismissDeclinedNotice();
    expect(useBuddyStore.getState().declinedNotice).toBe(false);
  });
});
