import { create } from "zustand";
import { DAILY_NUDGE_LIMIT } from "../data/buddySnapshots";
import type {
  BuddyActivityItem,
  BuddyPerson,
  BuddyReaction,
  BuddyStatus,
} from "../types/buddy";
import { buddyFirstName, canStartBuddyInvite, nudgesLeft } from "../utils/buddy";

function todayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export type BuddyStoreState = {
  status: BuddyStatus;
  person: BuddyPerson | null;
  declinedNotice: boolean;
  nudgesUsed: number;
  nudgeDayKey: string | null;
  lastNudgeAt: string | null;
  localActivity: BuddyActivityItem[];
  reactionsByRecordId: Record<string, BuddyReaction[]>;
  cheeredActivityIds: string[];
};

type BuddyStore = BuddyStoreState & {
  sendInvite: (person: BuddyPerson) => boolean;
  receiveInvite: (person: BuddyPerson) => boolean;
  cancelInvite: () => void;
  acceptInvite: () => void;
  declineInvite: () => void;
  markDeclined: () => void;
  dismissDeclinedNotice: () => void;
  removeBuddy: () => void;
  blockBuddy: () => void;
  sendNudge: () => boolean;
  reactToRecord: (recordId: string, reaction: BuddyReaction) => void;
  cheerActivity: (activityId: string) => void;
  reset: () => void;
};

export const INITIAL_BUDDY_STATE: BuddyStoreState = {
  status: "none",
  person: null,
  declinedNotice: false,
  nudgesUsed: 0,
  nudgeDayKey: null,
  lastNudgeAt: null,
  localActivity: [],
  reactionsByRecordId: {},
  cheeredActivityIds: [],
};

function resetNudgeIfNewDay(state: BuddyStoreState): BuddyStoreState {
  const today = todayKey();
  if (state.nudgeDayKey === today) return state;
  return {
    ...state,
    nudgesUsed: 0,
    nudgeDayKey: today,
  };
}

export const useBuddyStore = create<BuddyStore>((set, get) => ({
  ...INITIAL_BUDDY_STATE,

  sendInvite: (person) => {
    if (!canStartBuddyInvite(get().status)) return false;
    set({ status: "outgoing", person, declinedNotice: false });
    return true;
  },

  receiveInvite: (person) => {
    if (!canStartBuddyInvite(get().status)) return false;
    set({ status: "incoming", person, declinedNotice: false });
    return true;
  },

  cancelInvite: () => {
    if (get().status !== "outgoing") return;
    set({ ...INITIAL_BUDDY_STATE });
  },

  acceptInvite: () => {
    if (get().status !== "incoming" || !get().person) return;
    set({ status: "active", declinedNotice: false });
  },

  declineInvite: () => {
    if (get().status !== "incoming") return;
    set({ ...INITIAL_BUDDY_STATE });
  },

  markDeclined: () => {
    if (get().status !== "outgoing") return;
    set({ status: "none", person: null, declinedNotice: true });
  },

  dismissDeclinedNotice: () => {
    set({ declinedNotice: false });
  },

  removeBuddy: () => {
    if (get().status !== "active") return;
    set({ ...INITIAL_BUDDY_STATE });
  },

  blockBuddy: () => {
    if (get().status !== "active") return;
    set({ ...INITIAL_BUDDY_STATE });
  },

  sendNudge: () => {
    const current = resetNudgeIfNewDay(get());
    if (current.status !== "active" || !current.person) return false;
    if (nudgesLeft(current.nudgesUsed) <= 0) return false;

    const used = current.nudgesUsed + 1;
    const first = buddyFirstName(current.person.name);
    const item: BuddyActivityItem = {
      id: `nudge-${Date.now()}`,
      section: "today",
      timeLabel: new Date().toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      }),
      kind: "nudge",
      title: `You nudged ${first}`,
      detail: `${used}/${DAILY_NUDGE_LIMIT} nudges used`,
    };

    set({
      ...current,
      nudgesUsed: used,
      lastNudgeAt: new Date().toISOString(),
      localActivity: [item, ...current.localActivity],
    });
    return true;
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
