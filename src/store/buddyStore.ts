import { create } from "zustand";
import {
  acceptBuddyInvite,
  blockBuddy as apiBlockBuddy,
  cancelBuddyInvite,
  createBuddyInvite,
  declineBuddyInvite,
  getBuddy,
  getBuddyHome,
  nudgeBuddy,
  removeBuddy as apiRemoveBuddy,
  setBuddyPresence,
  type BuddyInviteTarget,
} from "../api/buddy";
import { ApiError } from "../api/errors";
import type { BuddyPresenceStatus } from "../api/types/buddy";
import { DAILY_NUDGE_LIMIT } from "../data/buddySnapshots";
import type {
  BuddyActivityItem,
  BuddyHome,
  BuddyPerson,
  BuddyReaction,
  BuddyState,
  BuddyStatus,
} from "../types/buddy";
import {
  buddyFirstName,
  buddyUtcDayKey,
  canStartBuddyInvite,
  nudgesLeft,
} from "../utils/buddy";

function fromServer(state: BuddyState): Partial<BuddyStoreState> {
  const next: Partial<BuddyStoreState> = {
    status: state.status,
    person: state.person,
    inviteId: state.inviteId,
    declinedNotice: state.declinedNotice,
    loaded: true,
    busy: false,
  };
  if (state.status !== "active") {
    next.home = null;
    next.nudgesUsed = 0;
    next.nudgeDayKey = null;
    next.nudgeBusy = false;
    next.lastNudgeAt = null;
    next.localActivity = [];
    next.reactionsByRecordId = {};
    next.cheeredActivityIds = [];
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

export type BuddyStoreState = {
  status: BuddyStatus;
  person: BuddyPerson | null;
  inviteId: string | null;
  declinedNotice: boolean;
  loaded: boolean;
  busy: boolean;
  home: BuddyHome | null;
  nudgesUsed: number;
  nudgeDayKey: string | null;
  nudgeBusy: boolean;
  lastNudgeAt: string | null;
  localActivity: BuddyActivityItem[];
  reactionsByRecordId: Record<string, BuddyReaction[]>;
  cheeredActivityIds: string[];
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
  reportPresence: (
    status: BuddyPresenceStatus,
    sessionLabel?: string,
  ) => Promise<void>;
  sendNudge: () => Promise<boolean>;
  reactToRecord: (recordId: string, reaction: BuddyReaction) => void;
  cheerActivity: (activityId: string) => void;
  reset: () => void;
};

export const INITIAL_BUDDY_STATE: BuddyStoreState = {
  status: "none",
  person: null,
  inviteId: null,
  declinedNotice: false,
  loaded: false,
  busy: false,
  home: null,
  nudgesUsed: 0,
  nudgeDayKey: null,
  nudgeBusy: false,
  lastNudgeAt: null,
  localActivity: [],
  reactionsByRecordId: {},
  cheeredActivityIds: [],
};

export const useBuddyStore = create<BuddyStore>((set, get) => ({
  ...INITIAL_BUDDY_STATE,

  refresh: async () => {
    try {
      const state = await getBuddy();
      set(fromServer(state));
      if (state.status === "active") {
        await get().refreshHome();
      }
    } catch {
      set({ loaded: true, busy: false });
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
        await get().refreshHome();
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
      set({ home: null });
      return;
    }
    try {
      const home = await getBuddyHome();
      set(applyHome(home));
    } catch {
      set({ home: null });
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
    const limit = current.home?.nudgeLimit ?? DAILY_NUDGE_LIMIT;
    const usedSoFar =
      current.nudgeDayKey === today ? current.nudgesUsed : 0;
    if (nudgesLeft(usedSoFar, limit) <= 0) return false;

    set({ nudgeBusy: true });
    try {
      const result = await nudgeBuddy();
      const person = get().person;
      if (!person) {
        set({ nudgeBusy: false });
        return false;
      }
      const first = buddyFirstName(person.name);
      const item: BuddyActivityItem = {
        id: `nudge-${Date.now()}`,
        section: "today",
        timeLabel: new Date().toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
        }),
        kind: "nudge",
        title: `You nudged ${first}`,
        detail: `${result.used}/${result.limit} nudges used`,
      };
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
              nudgeLimit: result.limit,
            }
          : home,
        localActivity: [item, ...get().localActivity],
      });
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) {
        const home = get().home;
        const cap = home?.nudgeLimit ?? DAILY_NUDGE_LIMIT;
        set({
          nudgeBusy: false,
          nudgesUsed: cap,
          nudgeDayKey: today,
          home: home
            ? { ...home, nudgesUsed: cap, nudgesLeft: 0 }
            : home,
        });
        return false;
      }
      set({ nudgeBusy: false });
      throw error;
    }
  },

  reactToRecord: (recordId, reaction) => {
    const current = get().reactionsByRecordId[recordId] ?? [];
    const next = current.includes(reaction)
      ? current.filter((item) => item !== reaction)
      : [...current, reaction];
    set({
      reactionsByRecordId: {
        ...get().reactionsByRecordId,
        [recordId]: next,
      },
    });
  },

  cheerActivity: (activityId) => {
    if (get().cheeredActivityIds.includes(activityId)) return;
    set({ cheeredActivityIds: [...get().cheeredActivityIds, activityId] });
  },

  reset: () => set({ ...INITIAL_BUDDY_STATE }),
}));
