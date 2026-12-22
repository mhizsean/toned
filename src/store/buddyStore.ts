import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import {
  acceptBuddyInvite,
  blockBuddy as apiBlockBuddy,
  cancelBuddyInvite,
  cheerBuddyActivity,
  createBuddyInvite,
  declineBuddyInvite,
  getBuddy,
  getBuddyActivity,
  getBuddyHome,
  nudgeBuddy,
  removeBuddy as apiRemoveBuddy,
  setBuddyPresence,
  toggleBuddyRecordReaction,
  type BuddyInviteTarget,
} from "../api/buddy";
import { ApiError, getErrorMessage } from "../api/errors";
import type { BuddyPresenceStatus } from "../api/types/buddy";
import { DAILY_NUDGE_LIMIT } from "../constants/buddy";
import type {
  BuddyActivityItem,
  BuddyHome,
  BuddyPerson,
  BuddyReaction,
  BuddyRecord,
  BuddyState,
  BuddyStatus,
} from "../types/buddy";
import {
  buddyUtcDayKey,
  canStartBuddyInvite,
  incomingBuddyNudgesToday,
  nudgesLeft,
} from "../utils/buddy";

const SEEN_NUDGES_KEY = "toned_seen_buddy_nudges";
const VIEWED_ACTIVITY_NUDGES_KEY = "toned_viewed_buddy_activity_nudges";

async function loadIdList(key: string): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

async function saveIdList(key: string, ids: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // Badge can return next launch if persistence fails.
  }
}

function unseenCount(items: BuddyActivityItem[], seenIds: string[]): number {
  const seen = new Set(seenIds);
  return incomingBuddyNudgesToday(items).filter((item) => !seen.has(item.id))
    .length;
}

function fromServer(state: BuddyState): Partial<BuddyStoreState> {
  const next: Partial<BuddyStoreState> = {
    status: state.status,
    person: state.person,
    inviteId: state.inviteId,
    declinedNotice: state.declinedNotice,
    loaded: true,
    busy: false,
    loadFailed: false,
    loadError: null,
    homeFailed: false,
    homeError: null,
  };
  if (state.status !== "active") {
    next.home = null;
    next.nudgesUsed = 0;
    next.nudgeDayKey = null;
    next.nudgeBusy = false;
    next.lastNudgeAt = null;
    next.activity = [];
    next.unseenNudgeCount = 0;
    next.unseenActivityNudgeCount = 0;
  }
  return next;
}

function applyHome(home: BuddyHome): Partial<BuddyStoreState> {
  return {
    home,
    person: home.person,
    nudgesUsed: home.nudgesUsed,
    nudgeDayKey: buddyUtcDayKey(),
  };
}

function allRecords(home: BuddyHome | null): BuddyRecord[] {
  if (!home) return [];
  return [...home.yourRecords, ...home.buddyRecords];
}

function patchRecordReactions(
  home: BuddyHome | null,
  recordId: string,
  reactions: BuddyReaction[],
  aliasId?: string,
): BuddyHome | null {
  if (!home) return home;
  const ids = new Set([recordId, aliasId].filter(Boolean) as string[]);
  const patch = (records: BuddyRecord[]) =>
    records.map((record) =>
      ids.has(record.id) ? { ...record, reactions } : record,
    );
  return {
    ...home,
    yourRecords: patch(home.yourRecords),
    buddyRecords: patch(home.buddyRecords),
  };
}

export type BuddyStoreState = {
  status: BuddyStatus;
  person: BuddyPerson | null;
  inviteId: string | null;
  declinedNotice: boolean;
  loaded: boolean;
  busy: boolean;
  loadFailed: boolean;
  loadError: string | null;
  homeFailed: boolean;
  homeError: string | null;
  home: BuddyHome | null;
  nudgesUsed: number;
  nudgeDayKey: string | null;
  nudgeBusy: boolean;
  lastNudgeAt: string | null;
  activity: BuddyActivityItem[];
  seenNudgeIds: string[];
  unseenNudgeCount: number;
  viewedActivityNudgeIds: string[];
  unseenActivityNudgeCount: number;
};

type BuddyStore = BuddyStoreState & {
  refresh: () => Promise<void>;
  invite: (target: BuddyInviteTarget) => Promise<boolean>;
  cancelInvite: () => Promise<void>;
  acceptInvite: () => Promise<void>;
  declineInvite: () => Promise<void>;
  dismissDeclinedNotice: () => void;
  removeBuddy: () => Promise<void>;
  blockBuddy: () => Promise<void>;
  refreshHome: () => Promise<void>;
  refreshActivity: () => Promise<void>;
  reportPresence: (
    status: BuddyPresenceStatus,
    sessionLabel?: string,
  ) => Promise<void>;
  sendNudge: () => Promise<boolean>;
  reactToRecord: (recordId: string, reaction: BuddyReaction) => Promise<void>;
  cheerActivity: (activityId: string) => Promise<void>;
  markNudgesSeen: () => Promise<void>;
  markActivityNudgesSeen: () => Promise<void>;
  reset: () => void;
};

export const INITIAL_BUDDY_STATE: BuddyStoreState = {
  status: "none",
  person: null,
  inviteId: null,
  declinedNotice: false,
  loaded: false,
  busy: false,
  loadFailed: false,
  loadError: null,
  homeFailed: false,
  homeError: null,
  home: null,
  nudgesUsed: 0,
  nudgeDayKey: null,
  nudgeBusy: false,
  lastNudgeAt: null,
  activity: [],
  seenNudgeIds: [],
  unseenNudgeCount: 0,
  viewedActivityNudgeIds: [],
  unseenActivityNudgeCount: 0,
};

export const useBuddyStore = create<BuddyStore>((set, get) => ({
  ...INITIAL_BUDDY_STATE,

  refresh: async () => {
    if (get().loadFailed && get().status === "none" && !get().person) {
      set({ loaded: false });
    }
    try {
      const state = await getBuddy();
      set(fromServer(state));
      if (state.status === "active") {
        await Promise.all([get().refreshHome(), get().refreshActivity()]);
      }
    } catch (error) {
      set({
        loaded: true,
        busy: false,
        loadFailed: true,
        loadError: getErrorMessage(error, "Couldn't load your buddy"),
      });
    }
  },

  invite: async (target) => {
    if (!canStartBuddyInvite(get().status)) return false;
    set({ busy: true });
    try {
      const state = await createBuddyInvite(target);
      set(fromServer(state));
      return true;
    } catch (error) {
      set({ busy: false });
      throw error;
    }
  },

  cancelInvite: async () => {
    const inviteId = get().inviteId;
    if (get().status !== "outgoing" || !inviteId) return;
    set({ busy: true });
    try {
      const state = await cancelBuddyInvite(inviteId);
      set(fromServer(state));
    } catch (error) {
      set({ busy: false });
      throw error;
    }
  },

  acceptInvite: async () => {
    const inviteId = get().inviteId;
    if (get().status !== "incoming" || !inviteId) return;
    set({ busy: true });
    try {
      const state = await acceptBuddyInvite(inviteId);
      set(fromServer(state));
      if (state.status === "active") {
        await Promise.all([get().refreshHome(), get().refreshActivity()]);
      }
    } catch (error) {
      set({ busy: false });
      throw error;
    }
  },

  declineInvite: async () => {
    const inviteId = get().inviteId;
    if (get().status !== "incoming" || !inviteId) return;
    set({ busy: true });
    try {
      const state = await declineBuddyInvite(inviteId);
      set(fromServer(state));
    } catch (error) {
      set({ busy: false });
      throw error;
    }
  },

  dismissDeclinedNotice: () => {
    set({ declinedNotice: false });
  },

  removeBuddy: async () => {
    if (get().status !== "active") return;
    set({ busy: true });
    try {
      const state = await apiRemoveBuddy();
      set(fromServer(state));
    } catch (error) {
      set({ busy: false });
      throw error;
    }
  },

  blockBuddy: async () => {
    if (get().status !== "active") return;
    const userId = get().person?.id;
    set({ busy: true });
    try {
      const state = await apiBlockBuddy(userId);
      set(fromServer(state));
    } catch (error) {
      set({ busy: false });
      throw error;
    }
  },

  refreshHome: async () => {
    if (get().status !== "active") {
      set({ home: null, homeFailed: false, homeError: null });
      return;
    }
    if (get().homeFailed && !get().home) {
      set({ homeFailed: false, homeError: null });
    }
    try {
      const home = await getBuddyHome();
      set({ ...applyHome(home), homeFailed: false, homeError: null });
    } catch (error) {
      set({
        homeFailed: true,
        homeError: getErrorMessage(error, "Couldn't load buddy details"),
      });
    }
  },

  refreshActivity: async () => {
    if (get().status !== "active") {
      set({
        activity: [],
        unseenNudgeCount: 0,
        unseenActivityNudgeCount: 0,
      });
      return;
    }
    try {
      const { items } = await getBuddyActivity();
      const seenNudgeIds =
        get().seenNudgeIds.length > 0
          ? get().seenNudgeIds
          : await loadIdList(SEEN_NUDGES_KEY);
      const viewedActivityNudgeIds =
        get().viewedActivityNudgeIds.length > 0
          ? get().viewedActivityNudgeIds
          : await loadIdList(VIEWED_ACTIVITY_NUDGES_KEY);
      set({
        activity: items,
        seenNudgeIds,
        viewedActivityNudgeIds,
        unseenNudgeCount: unseenCount(items, seenNudgeIds),
        unseenActivityNudgeCount: unseenCount(items, viewedActivityNudgeIds),
      });
    } catch {
      // Keep the last good feed if the request fails.
    }
  },

  reportPresence: async (status, sessionLabel) => {
    if (get().status !== "active") return;
    try {
      const home = await setBuddyPresence(status, sessionLabel);
      set(applyHome(home));
    } catch {
      // Offline or unpaired — training still continues locally.
    }
  },

  sendNudge: async () => {
    const current = get();
    if (current.status !== "active" || !current.person) return false;
    if (current.nudgeBusy) return false;

    const today = buddyUtcDayKey();
    const usedSoFar =
      current.nudgeDayKey === today ? current.nudgesUsed : 0;
    if (nudgesLeft(usedSoFar, DAILY_NUDGE_LIMIT) <= 0) return false;

    set({ nudgeBusy: true });
    try {
      const result = await nudgeBuddy();
      const home = get().home;
      set({
        nudgeBusy: false,
        nudgesUsed: result.used,
        nudgeDayKey: today,
        lastNudgeAt: new Date().toISOString(),
        home: home
          ? {
              ...home,
              nudgesUsed: result.used,
              nudgesLeft: result.left,
              nudgeLimit: DAILY_NUDGE_LIMIT,
            }
          : home,
      });
      await get().refreshActivity();
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) {
        const home = get().home;
        set({
          nudgeBusy: false,
          nudgesUsed: DAILY_NUDGE_LIMIT,
          nudgeDayKey: today,
          home: home
            ? {
                ...home,
                nudgesUsed: DAILY_NUDGE_LIMIT,
                nudgesLeft: 0,
                nudgeLimit: DAILY_NUDGE_LIMIT,
              }
            : home,
        });
        return false;
      }
      set({ nudgeBusy: false });
      throw error;
    }
  },

  reactToRecord: async (recordId, reaction) => {
    if (get().status !== "active") return;
    const home = get().home;
    const current =
      allRecords(home).find((record) => record.id === recordId)?.reactions ?? [];
    const next = current.includes(reaction)
      ? current.filter((item) => item !== reaction)
      : [...current, reaction];
    set({ home: patchRecordReactions(home, recordId, next) });
    try {
      const result = await toggleBuddyRecordReaction(recordId, reaction);
      set({
        home: patchRecordReactions(
          get().home,
          recordId,
          result.reactions,
          result.id,
        ),
      });
      await get().refreshActivity();
    } catch (error) {
      set({ home: patchRecordReactions(get().home, recordId, current) });
      throw error;
    }
  },

  cheerActivity: async (activityId) => {
    if (get().status !== "active") return;
    const match = get().activity.find((item) => item.id === activityId);
    if (!match?.canCheer || match.cheered) return;

    set({
      activity: get().activity.map((item) =>
        item.id === activityId ? { ...item, cheered: true } : item,
      ),
    });
    try {
      await cheerBuddyActivity(activityId);
    } catch (error) {
      set({
        activity: get().activity.map((item) =>
          item.id === activityId ? { ...item, cheered: false } : item,
        ),
      });
      throw error;
    }
  },

  markNudgesSeen: async () => {
    const incomingIds = incomingBuddyNudgesToday(get().activity).map(
      (item) => item.id,
    );
    if (incomingIds.length === 0) {
      set({ unseenNudgeCount: 0 });
      return;
    }
    const seenNudgeIds = Array.from(
      new Set([...get().seenNudgeIds, ...incomingIds]),
    );
    set({ seenNudgeIds, unseenNudgeCount: 0 });
    await saveIdList(SEEN_NUDGES_KEY, seenNudgeIds);
  },

  markActivityNudgesSeen: async () => {
    const incomingIds = incomingBuddyNudgesToday(get().activity).map(
      (item) => item.id,
    );
    if (incomingIds.length === 0) {
      set({ unseenActivityNudgeCount: 0 });
      return;
    }
    const viewedActivityNudgeIds = Array.from(
      new Set([...get().viewedActivityNudgeIds, ...incomingIds]),
    );
    set({ viewedActivityNudgeIds, unseenActivityNudgeCount: 0 });
    await saveIdList(VIEWED_ACTIVITY_NUDGES_KEY, viewedActivityNudgeIds);
  },

  reset: () => set({ ...INITIAL_BUDDY_STATE }),
}));
