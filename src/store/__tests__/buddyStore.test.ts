import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  acceptBuddyInvite,
  blockBuddy,
  cancelBuddyInvite,
  cheerBuddyActivity,
  createBuddyInvite,
  declineBuddyInvite,
  getBuddy,
  getBuddyActivity,
  getBuddyHome,
  nudgeBuddy,
  removeBuddy,
  setBuddyPresence,
  toggleBuddyRecordReaction,
} from "../../api/buddy";
import { ApiError } from "../../api/errors";
import type {
  BuddyActivityItem,
  BuddyHome,
  BuddyPerson,
  BuddyRecord,
  BuddyState,
} from "../../types/buddy";
import { INITIAL_BUDDY_STATE, useBuddyStore } from "../buddyStore";

jest.mock("../../api/buddy", () => ({
  getBuddy: jest.fn(),
  getBuddyHome: jest.fn(),
  getBuddyActivity: jest.fn(),
  setBuddyPresence: jest.fn(),
  nudgeBuddy: jest.fn(),
  cheerBuddyActivity: jest.fn(),
  toggleBuddyRecordReaction: jest.fn(),
  createBuddyInvite: jest.fn(),
  cancelBuddyInvite: jest.fn(),
  acceptBuddyInvite: jest.fn(),
  declineBuddyInvite: jest.fn(),
  removeBuddy: jest.fn(),
  blockBuddy: jest.fn(),
}));

const dave: BuddyPerson = {
  id: "dave",
  name: "Dave",
  username: "davefitness",
  goals: ["build-muscle"],
  experience: "intermediate",
  frequency: "5-6x",
};
const alex: BuddyPerson = {
  id: "alex",
  name: "Alex",
  username: "alex",
  goals: ["general-fitness"],
  experience: "intermediate",
  frequency: "3-4x",
  invitedYou: true,
};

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

function alexHome(overrides: Partial<BuddyHome> = {}): BuddyHome {
  return {
    person: alex,
    trainingStatus: "not_started",
    sessionLabel: "",
    updatedAt: null,
    streakDays: 2,
    yourWeekSessions: 0,
    buddyWeekSessions: 1,
    yourRecords: [],
    buddyRecords: [],
    nudgesUsed: 0,
    nudgesLeft: 3,
    nudgeLimit: 3,
    ...overrides,
  };
}

const ALEX_NUDGE: BuddyActivityItem = {
  id: "nudge:1",
  section: "today",
  timeLabel: "5:00 PM",
  kind: "nudge",
  title: "You nudged Alex",
};

const ALEX_NUDGED_YOU: BuddyActivityItem = {
  id: "nudge:in-1",
  section: "today",
  timeLabel: "1:12 PM",
  kind: "nudge",
  title: "Alex nudged you",
};

const ALEX_COMPLETED: BuddyActivityItem = {
  id: "completed:alex:today",
  section: "today",
  timeLabel: "3:10 PM",
  kind: "completed",
  title: "Alex completed Upper Body",
  canCheer: true,
  cheered: false,
};

const ALEX_SQUAT: BuddyRecord = {
  id: "alex:Back Squat",
  owner: "buddy",
  exercise: "Back Squat",
  primary: "125kg",
  ago: "1 day ago",
  reactions: ["fire"],
};

describe("buddyStore", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    useBuddyStore.getState().reset();
    jest.mocked(getBuddy).mockReset();
    jest.mocked(getBuddyHome).mockReset();
    jest.mocked(setBuddyPresence).mockReset();
    jest.mocked(createBuddyInvite).mockReset();
    jest.mocked(cancelBuddyInvite).mockReset();
    jest.mocked(acceptBuddyInvite).mockReset();
    jest.mocked(declineBuddyInvite).mockReset();
    jest.mocked(removeBuddy).mockReset();
    jest.mocked(blockBuddy).mockReset();
    jest.mocked(nudgeBuddy).mockReset();
    jest.mocked(getBuddyActivity).mockReset();
    jest.mocked(cheerBuddyActivity).mockReset();
    jest.mocked(toggleBuddyRecordReaction).mockReset();
    jest.mocked(getBuddyHome).mockResolvedValue(alexHome());
    jest.mocked(getBuddyActivity).mockResolvedValue({ items: [] });
    jest.mocked(setBuddyPresence).mockResolvedValue(alexHome());
  });

  it("hydrates from GET /buddy", async () => {
    jest.mocked(getBuddy).mockResolvedValue(outgoingDave());
    await useBuddyStore.getState().refresh();
    expect(useBuddyStore.getState()).toMatchObject({
      status: "outgoing",
      person: dave,
      inviteId: "inv-1",
      loaded: true,
      loadFailed: false,
    });
  });

  it("records a GET /buddy failure instead of looking unpaired", async () => {
    jest
      .mocked(getBuddy)
      .mockRejectedValue(new ApiError(503, "Could not fetch auth signing keys"));
    await useBuddyStore.getState().refresh();
    expect(useBuddyStore.getState()).toMatchObject({
      status: "none",
      person: null,
      loaded: true,
      loadFailed: true,
      loadError: "Could not fetch auth signing keys",
    });
  });

  it("keeps the last pairing if a later GET /buddy fails", async () => {
    useBuddyStore.setState({
      ...outgoingDave(),
      loaded: true,
    });
    jest.mocked(getBuddy).mockRejectedValue(new ApiError(503, "Unavailable"));
    await useBuddyStore.getState().refresh();
    expect(useBuddyStore.getState()).toMatchObject({
      status: "outgoing",
      person: dave,
      loaded: true,
      loadFailed: true,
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
    expect(getBuddyHome).toHaveBeenCalled();
    expect(getBuddyActivity).toHaveBeenCalled();
    expect(useBuddyStore.getState().status).toBe("active");
    expect(useBuddyStore.getState().home?.person.id).toBe(alex.id);
    expect(await useBuddyStore.getState().invite({ username: "davefitness" })).toBe(
      false,
    );
  });

  it("loads paired home after GET /buddy when active", async () => {
    jest.mocked(getBuddy).mockResolvedValue(activeAlex());
    jest.mocked(getBuddyHome).mockResolvedValue(
      alexHome({
        trainingStatus: "in_progress",
        sessionLabel: "Upper Body",
        streakDays: 7,
      }),
    );
    jest.mocked(getBuddyActivity).mockResolvedValue({ items: [ALEX_COMPLETED] });
    await useBuddyStore.getState().refresh();
    expect(getBuddyHome).toHaveBeenCalled();
    expect(getBuddyActivity).toHaveBeenCalled();
    expect(useBuddyStore.getState().home).toMatchObject({
      trainingStatus: "in_progress",
      sessionLabel: "Upper Body",
      streakDays: 7,
    });
    expect(useBuddyStore.getState().activity).toEqual([ALEX_COMPLETED]);
  });

  it("keeps home empty and flags failure when GET /buddy/home fails", async () => {
    jest.mocked(getBuddy).mockResolvedValue(activeAlex());
    jest
      .mocked(getBuddyHome)
      .mockRejectedValue(new ApiError(503, "Buddy home unavailable"));
    await useBuddyStore.getState().refresh();
    expect(useBuddyStore.getState()).toMatchObject({
      status: "active",
      loaded: true,
      home: null,
      homeFailed: true,
      homeError: "Buddy home unavailable",
    });
  });

  it("keeps the last home payload if a later home refresh fails", async () => {
    useBuddyStore.setState({
      ...activeAlex(),
      loaded: true,
      home: alexHome({ streakDays: 7 }),
    });
    jest
      .mocked(getBuddyHome)
      .mockRejectedValue(new ApiError(503, "Buddy home unavailable"));
    await useBuddyStore.getState().refreshHome();
    expect(useBuddyStore.getState().home?.streakDays).toBe(7);
    expect(useBuddyStore.getState().homeFailed).toBe(true);
  });

  it("posts presence and stores the returned home", async () => {
    useBuddyStore.setState({ ...activeAlex(), loaded: true });
    jest.mocked(setBuddyPresence).mockResolvedValue(
      alexHome({
        trainingStatus: "in_progress",
        sessionLabel: "Upper Body",
      }),
    );
    await useBuddyStore.getState().reportPresence("started", "Upper Body");
    expect(setBuddyPresence).toHaveBeenCalledWith("started", "Upper Body");
    expect(useBuddyStore.getState().home?.trainingStatus).toBe("in_progress");
  });

  it("skips presence when unpaired", async () => {
    await useBuddyStore.getState().reportPresence("started", "Upper Body");
    expect(setBuddyPresence).not.toHaveBeenCalled();
  });

  it("clears home after remove", async () => {
    useBuddyStore.setState({
      ...activeAlex(),
      loaded: true,
      home: alexHome(),
    });
    jest.mocked(removeBuddy).mockResolvedValue(noneState());
    await useBuddyStore.getState().removeBuddy();
    expect(useBuddyStore.getState().home).toBeNull();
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

  it("posts nudges until the daily cap", async () => {
    useBuddyStore.setState({ ...activeAlex(), loaded: true });
    jest
      .mocked(nudgeBuddy)
      .mockResolvedValueOnce({ used: 1, left: 2, limit: 3 })
      .mockResolvedValueOnce({ used: 2, left: 1, limit: 3 })
      .mockResolvedValueOnce({ used: 3, left: 0, limit: 3 });
    jest.mocked(getBuddyActivity).mockResolvedValue({ items: [ALEX_NUDGE] });

    expect(await useBuddyStore.getState().sendNudge()).toBe(true);
    expect(await useBuddyStore.getState().sendNudge()).toBe(true);
    expect(await useBuddyStore.getState().sendNudge()).toBe(true);
    expect(await useBuddyStore.getState().sendNudge()).toBe(false);
    expect(nudgeBuddy).toHaveBeenCalledTimes(3);
    expect(useBuddyStore.getState().nudgesUsed).toBe(3);
    expect(getBuddyActivity).toHaveBeenCalled();
    expect(useBuddyStore.getState().activity[0]?.title).toBe("You nudged Alex");
  });

  it("treats a 429 as the daily cap", async () => {
    useBuddyStore.setState({
      ...activeAlex(),
      loaded: true,
      home: alexHome(),
    });
    jest
      .mocked(nudgeBuddy)
      .mockRejectedValue(new ApiError(429, "Daily nudge limit reached"));

    expect(await useBuddyStore.getState().sendNudge()).toBe(false);
    expect(useBuddyStore.getState().nudgesUsed).toBe(3);
    expect(useBuddyStore.getState().home?.nudgesLeft).toBe(0);
  });

  it("skips nudges when unpaired", async () => {
    expect(await useBuddyStore.getState().sendNudge()).toBe(false);
    expect(nudgeBuddy).not.toHaveBeenCalled();
  });

  it("cheers a completed workout", async () => {
    useBuddyStore.setState({
      ...activeAlex(),
      loaded: true,
      activity: [ALEX_COMPLETED],
    });
    jest.mocked(cheerBuddyActivity).mockResolvedValue({
      id: ALEX_COMPLETED.id,
      cheered: true,
    });

    await useBuddyStore.getState().cheerActivity(ALEX_COMPLETED.id);
    await useBuddyStore.getState().cheerActivity(ALEX_COMPLETED.id);

    expect(cheerBuddyActivity).toHaveBeenCalledTimes(1);
    expect(cheerBuddyActivity).toHaveBeenCalledWith(ALEX_COMPLETED.id);
    expect(useBuddyStore.getState().activity[0]?.cheered).toBe(true);
  });

  it("reverts a cheer if the request fails", async () => {
    useBuddyStore.setState({
      ...activeAlex(),
      loaded: true,
      activity: [ALEX_COMPLETED],
    });
    jest
      .mocked(cheerBuddyActivity)
      .mockRejectedValue(new ApiError(404, "Activity not found"));

    await expect(
      useBuddyStore.getState().cheerActivity(ALEX_COMPLETED.id),
    ).rejects.toMatchObject({ status: 404 });
    expect(useBuddyStore.getState().activity[0]?.cheered).toBe(false);
  });

  it("toggles a record reaction on the home payload", async () => {
    useBuddyStore.setState({
      ...activeAlex(),
      loaded: true,
      home: alexHome({ buddyRecords: [ALEX_SQUAT] }),
    });
    jest
      .mocked(toggleBuddyRecordReaction)
      .mockResolvedValueOnce({
        id: ALEX_SQUAT.id,
        reactions: ["fire", "clap"],
      })
      .mockResolvedValueOnce({
        id: ALEX_SQUAT.id,
        reactions: ["fire"],
      });

    await useBuddyStore.getState().reactToRecord(ALEX_SQUAT.id, "clap");
    expect(toggleBuddyRecordReaction).toHaveBeenCalledWith(ALEX_SQUAT.id, "clap");
    expect(useBuddyStore.getState().home?.buddyRecords[0]?.reactions).toEqual([
      "fire",
      "clap",
    ]);
    expect(getBuddyActivity).toHaveBeenCalled();

    await useBuddyStore.getState().reactToRecord(ALEX_SQUAT.id, "clap");
    expect(useBuddyStore.getState().home?.buddyRecords[0]?.reactions).toEqual([
      "fire",
    ]);
  });

  it("reverts a record reaction if the request fails", async () => {
    useBuddyStore.setState({
      ...activeAlex(),
      loaded: true,
      home: alexHome({ buddyRecords: [ALEX_SQUAT] }),
    });
    jest
      .mocked(toggleBuddyRecordReaction)
      .mockRejectedValue(new ApiError(404, "Record not found"));

    await expect(
      useBuddyStore.getState().reactToRecord(ALEX_SQUAT.id, "clap"),
    ).rejects.toMatchObject({ status: 404 });
    expect(useBuddyStore.getState().home?.buddyRecords[0]?.reactions).toEqual([
      "fire",
    ]);
  });

  it("skips record reactions when unpaired", async () => {
    await useBuddyStore.getState().reactToRecord("alex:Back Squat", "clap");
    expect(toggleBuddyRecordReaction).not.toHaveBeenCalled();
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

  it("tracks unseen incoming nudges until they are viewed", async () => {
    jest.mocked(getBuddy).mockResolvedValue(activeAlex());
    jest.mocked(getBuddyActivity).mockResolvedValue({
      items: [ALEX_NUDGED_YOU],
    });
    await useBuddyStore.getState().refresh();
    expect(useBuddyStore.getState().unseenNudgeCount).toBe(1);
    expect(useBuddyStore.getState().unseenActivityNudgeCount).toBe(1);

    await useBuddyStore.getState().markNudgesSeen();
    expect(useBuddyStore.getState().unseenNudgeCount).toBe(0);
    expect(useBuddyStore.getState().unseenActivityNudgeCount).toBe(1);

    await useBuddyStore.getState().markActivityNudgesSeen();
    expect(useBuddyStore.getState().unseenActivityNudgeCount).toBe(0);
  });
});
