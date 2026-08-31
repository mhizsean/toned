import type { BuddyActivityItem, BuddyRecord, BuddySnapshot } from "../types/buddy";

export const DAILY_NUDGE_LIMIT = 3;

export const BUDDY_REACTION_EMOJI = {
  clap: "👏",
  fire: "🔥",
  flex: "💪",
  heart: "❤️",
  hands: "🙌",
} as const;

const DAVE_RECORDS: BuddyRecord[] = [
  {
    id: "buddy:dave:squat",
    owner: "buddy",
    exercise: "Back Squat",
    primary: "125kg",
    ago: "1 week ago",
    reactions: ["fire"],
  },
  {
    id: "buddy:dave:pullups",
    owner: "buddy",
    exercise: "Pull-ups",
    primary: "15 reps",
    ago: "2 weeks ago",
    reactions: ["clap", "flex"],
  },
];

const DAVE_ACTIVITY: BuddyActivityItem[] = [
  {
    id: "act-dave-complete",
    section: "today",
    timeLabel: "3:10 PM",
    kind: "completed",
    title: "Dave completed Upper Body",
    detail: "5 exercises · 45 min",
    canCheer: true,
  },
  {
    id: "act-dave-started",
    section: "today",
    timeLabel: "1:45 PM",
    kind: "started",
    title: "Dave started training",
  },
  {
    id: "act-dave-pr",
    section: "week",
    timeLabel: "Sat",
    kind: "pr",
    title: "Dave PR'd Squat (125kg) 🔥",
  },
  {
    id: "act-dave-both",
    section: "week",
    timeLabel: "Thu",
    kind: "both",
    title: "Both completed workouts",
  },
];

const SNAPSHOTS: Record<string, BuddySnapshot> = {
  dave: {
    trainingStatus: "in_progress",
    sessionLabel: "Upper Body",
    updatedAgo: "45 min ago",
    streakDays: 7,
    weekSessions: 3,
    records: DAVE_RECORDS,
    activity: DAVE_ACTIVITY,
  },
  rita: {
    trainingStatus: "completed",
    sessionLabel: "Glutes & Legs",
    updatedAgo: "2 hr ago",
    streakDays: 4,
    weekSessions: 4,
    records: [
      {
        id: "buddy:rita:hip",
        owner: "buddy",
        exercise: "Hip Thrust",
        primary: "80kg",
        ago: "2 days ago",
        reactions: ["clap"],
      },
    ],
    activity: [
      {
        id: "act-rita-complete",
        section: "today",
        timeLabel: "9:20 AM",
        kind: "completed",
        title: "Rita completed Glutes & Legs",
        detail: "4 exercises · 38 min",
        canCheer: true,
      },
    ],
  },
  alex: {
    trainingStatus: "not_started",
    sessionLabel: "",
    updatedAgo: "",
    streakDays: 2,
    weekSessions: 1,
    records: [
      {
        id: "buddy:alex:press",
        owner: "buddy",
        exercise: "Bench Press",
        primary: "70kg",
        ago: "5 days ago",
        reactions: [],
      },
    ],
    activity: [
      {
        id: "act-alex-week",
        section: "week",
        timeLabel: "Mon",
        kind: "completed",
        title: "Alex completed Full Body",
        detail: "6 exercises · 50 min",
        canCheer: true,
      },
    ],
  },
};

const EMPTY_SNAPSHOT: BuddySnapshot = {
  trainingStatus: "not_started",
  sessionLabel: "",
  updatedAgo: "",
  streakDays: 0,
  weekSessions: 0,
  records: [],
  activity: [],
};

export function getBuddySnapshot(personId: string): BuddySnapshot {
  return SNAPSHOTS[personId] ?? EMPTY_SNAPSHOT;
}
