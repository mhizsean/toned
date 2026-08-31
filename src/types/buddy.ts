export type BuddyStatus = "none" | "outgoing" | "incoming" | "active";

export type BuddyPerson = {
  id: string;
  name: string;
  username: string;
  email?: string;
  avatarId?: string | null;
  goals: string[];
  experience: string | null;
  frequency: string | null;
  invitedYou?: boolean;
};

export type BuddyDirectoryUser = BuddyPerson;

export type BuddyTrainingStatus = "not_started" | "in_progress" | "completed";

export const BUDDY_REACTIONS = ["clap", "fire", "flex", "heart", "hands"] as const;
export type BuddyReaction = (typeof BUDDY_REACTIONS)[number];

export type BuddyActivityKind =
  | "completed"
  | "nudge"
  | "started"
  | "pr"
  | "both"
  | "eod"
  | "reacted";

export type BuddyActivitySection = "today" | "week";

export type BuddyActivityItem = {
  id: string;
  section: BuddyActivitySection;
  timeLabel: string;
  kind: BuddyActivityKind;
  title: string;
  detail?: string;
  canCheer?: boolean;
  cheered?: boolean;
};

export type BuddyRecord = {
  id: string;
  owner: "you" | "buddy";
  exercise: string;
  primary: string;
  ago: string;
  reactions: BuddyReaction[];
};

export type BuddyState = {
  status: BuddyStatus;
  person: BuddyPerson | null;
  inviteId: string | null;
  declinedNotice: boolean;
};

export type BuddyHome = {
  person: BuddyPerson;
  trainingStatus: BuddyTrainingStatus;
  sessionLabel: string;
  updatedAt: string | null;
  streakDays: number;
  yourWeekSessions: number;
  buddyWeekSessions: number;
  yourRecords: BuddyRecord[];
  buddyRecords: BuddyRecord[];
  nudgesUsed: number;
  nudgesLeft: number;
  nudgeLimit: number;
};

export type BuddySnapshot = {
  trainingStatus: BuddyTrainingStatus;
  sessionLabel: string;
  updatedAgo: string;
  streakDays: number;
  weekSessions: number;
  records: BuddyRecord[];
  activity: BuddyActivityItem[];
};
