import { beforeEach, describe, expect, it } from "@jest/globals";
import { MOCK_BUDDY_USERS } from "../../data/buddyDirectory";
import { INITIAL_BUDDY_STATE, useBuddyStore } from "../buddyStore";

const dave = MOCK_BUDDY_USERS[0];
const alex = MOCK_BUDDY_USERS[2];

describe("buddyStore", () => {
  beforeEach(() => {
    useBuddyStore.getState().reset();
  });

  it("sends one outgoing invite at a time", () => {
    expect(useBuddyStore.getState().sendInvite(dave)).toBe(true);
    expect(useBuddyStore.getState()).toMatchObject({
      status: "outgoing",
      person: dave,
    });
    expect(useBuddyStore.getState().sendInvite(alex)).toBe(false);
    expect(useBuddyStore.getState().person?.id).toBe("dave");
  });

  it("receives an incoming invite only when free", () => {
    expect(useBuddyStore.getState().receiveInvite(alex)).toBe(true);
    expect(useBuddyStore.getState().status).toBe("incoming");
    expect(useBuddyStore.getState().receiveInvite(dave)).toBe(false);
  });

  it("locks both people after accept", () => {
    useBuddyStore.getState().receiveInvite(alex);
    useBuddyStore.getState().acceptInvite();
    expect(useBuddyStore.getState().status).toBe("active");
    expect(useBuddyStore.getState().sendInvite(dave)).toBe(false);
    expect(useBuddyStore.getState().receiveInvite(dave)).toBe(false);
  });

  it("returns to empty after cancel, decline, or remove", () => {
    useBuddyStore.getState().sendInvite(dave);
    useBuddyStore.getState().cancelInvite();
    expect(useBuddyStore.getState()).toMatchObject(INITIAL_BUDDY_STATE);

    useBuddyStore.getState().receiveInvite(alex);
    useBuddyStore.getState().declineInvite();
    expect(useBuddyStore.getState()).toMatchObject(INITIAL_BUDDY_STATE);

    useBuddyStore.getState().receiveInvite(alex);
    useBuddyStore.getState().acceptInvite();
    useBuddyStore.getState().removeBuddy();
    expect(useBuddyStore.getState()).toMatchObject(INITIAL_BUDDY_STATE);
  });

  it("allows 3 nudges a day and no more", () => {
    useBuddyStore.getState().receiveInvite(alex);
    useBuddyStore.getState().acceptInvite();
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

  it("shows a declined notice when the other person rejects", () => {
    useBuddyStore.getState().sendInvite(dave);
    useBuddyStore.getState().markDeclined();
    expect(useBuddyStore.getState()).toMatchObject({
      status: "none",
      person: null,
      declinedNotice: true,
    });
    useBuddyStore.getState().dismissDeclinedNotice();
    expect(useBuddyStore.getState().declinedNotice).toBe(false);
  });
});
