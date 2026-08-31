
export type BuddyViewStatus = "none" | "outgoing" | "incoming" | "active";

export type BuddyPersonPublic = {
  id: string;
  name: string;
  username: string | null;
  avatar_id: string | null;
  goals: string[];
  experience: string | null;
  frequency: string | null;
  invited_you: boolean;
};

export type BuddySearchResponse = {
  users: BuddyPersonPublic[];
};

export type BuddyInviteRequest = {
  email?: string | null;
  username?: string | null;
};

export type BuddyBlockRequest = {
  user_id?: string | null;
};

export type BuddyStateResponse = {
  status: BuddyViewStatus;
  person: BuddyPersonPublic | null;
  invite_id: string | null;
  declined_notice: boolean;
};

export type BuddyTrainingStatus = "not_started" | "in_progress" | "completed";
export type BuddyRecordOwner = "you" | "buddy";
export type BuddyPresenceStatus = "started" | "finished";
export type BuddyReaction = "clap" | "fire" | "flex" | "heart" | "hands";

export type BuddyHomeRecord = {
  id: string;
  owner: BuddyRecordOwner;
  exercise: string;
  primary: string;
  achieved_on: string;
  ago: string;
  reactions: BuddyReaction[];
};

export type BuddyHomeResponse = {
  person: BuddyPersonPublic;
  training_status: BuddyTrainingStatus;
  session_label: string;
  updated_at: string | null;
  streak_days: number;
  your_week_sessions: number;
  buddy_week_sessions: number;
  your_records: BuddyHomeRecord[];
  buddy_records: BuddyHomeRecord[];
  nudges_used: number;
  nudges_left: number;
  nudge_limit: number;
};

export type BuddyPresenceRequest = {
  status: BuddyPresenceStatus;
  session_label?: string | null;
};

export type BuddyNudgeResponse = {
  used: number;
  left: number;
  limit: number;
};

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
  time_label: string;
  kind: BuddyActivityKind;
  title: string;
  detail: string | null;
  can_cheer: boolean;
  cheered: boolean;
};

export type BuddyActivityResponse = {
  items: BuddyActivityItem[];
};

export type BuddyCheerResponse = {
  id: string;
  cheered: boolean;
};

export type BuddyRecordReactionsRequest = {
  reaction: BuddyReaction;
};

export type BuddyRecordReactionsResponse = {
  id: string;
  reactions: BuddyReaction[];
};

export type BuddyPushTokenResponse = {
  message: string;
};

export type BuddyEodNudgeResponse = {
  logged: boolean;
  day_key: string;
};
