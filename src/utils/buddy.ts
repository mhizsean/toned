import {
  EXPERIENCE_LEVELS,
  TRAINING_GOALS,
  WORKOUT_FREQUENCIES,
} from "../constants/onboarding";
import { MOCK_BUDDY_USERS } from "../data/buddyDirectory";
import { DAILY_NUDGE_LIMIT } from "../data/buddySnapshots";
import type {
  BuddyPerson,
  BuddyReaction,
  BuddyRecord,
  BuddyStatus,
  BuddyTrainingStatus,
} from "../types/buddy";
import { Session } from "../types";
import { displayNameFromEmail } from "./profile";
import { formatPRPrimary, rankedPersonalRecords } from "./prCalculations";
import { normalizeUsername, profileDisplayHandle } from "./username";

export function canStartBuddyInvite(status: BuddyStatus): boolean {
  return status === "none";
}

/** UTC calendar day, matching the backend nudge cap. */
export function buddyUtcDayKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function buddyFirstName(name: string): string {
  const first = name.trim().split(/\s+/)[0];
  return first || "them";
}

export function buddyMentionName(person: Pick<BuddyPerson, "name" | "username">): string {
  return profileDisplayHandle(person) ?? buddyFirstName(person.name);
}

export function buddyCardCopy(
  status: Exclude<BuddyStatus, "none">,
  person: Pick<BuddyPerson, "name" | "username">,
): { waiting: string; headline: string | null } {
  const first = buddyFirstName(person.name);
  const mention = buddyMentionName(person);

  if (status === "outgoing") {
    return {
      waiting: `Waiting for ${mention} to accept your invite`,
      headline: `You invited ${first} to be your buddy`,
    };
  }

  if (status === "incoming") {
    return {
      waiting: `${first} wants to be your workout buddy`,
      headline: `Join ${first} in working out`,
    };
  }

  return {
    waiting: "You can only have 1 buddy at a time",
    headline: `Working out with ${first}`,
  };
}

export function normalizeBuddyEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function findDirectoryUserByEmail(
  email: string,
): BuddyPerson | undefined {
  const normalized = normalizeBuddyEmail(email);
  return MOCK_BUDDY_USERS.find(
    (user) => user.email && normalizeBuddyEmail(user.email) === normalized,
  );
}

export function findDirectoryUserByUsername(
  username: string,
): BuddyPerson | undefined {
  const normalized = normalizeUsername(username);
  return MOCK_BUDDY_USERS.find(
    (user) => normalizeUsername(user.username) === normalized,
  );
}

export function personFromEmail(email: string): BuddyPerson {
  const match = findDirectoryUserByEmail(email);
  if (match) return match;

  const normalized = normalizeBuddyEmail(email);
  return {
    id: `email:${normalized}`,
    name: displayNameFromEmail(normalized),
    username: "",
    email: normalized,
    goals: [],
    experience: null,
    frequency: null,
  };
}

const FREQUENCY_DISPLAY: Record<string, string> = {
  "1-2x": "1-2 days / week",
  "3-4x": "3-4 days / week",
  "5-6x": "5-6 days / week",
  daily: "Daily",
};

export function buddyPrimaryGoalLabel(person: Pick<BuddyPerson, "goals">): string {
  const first = person.goals[0];
  if (!first) return "—";
  return TRAINING_GOALS.find((goal) => goal.id === first)?.label ?? first;
}

export function buddyExperienceLabel(
  person: Pick<BuddyPerson, "experience">,
): string {
  const id = person.experience?.trim();
  if (!id) return "—";
  return EXPERIENCE_LEVELS.find((level) => level.id === id)?.label ?? id;
}

export function buddyFrequencyLabel(
  person: Pick<BuddyPerson, "frequency">,
): string {
  const id = person.frequency?.trim();
  if (!id) return "—";
  return (
    FREQUENCY_DISPLAY[id] ??
    WORKOUT_FREQUENCIES.find((option) => option.id === id)?.label ??
    id
  );
}

export function searchBuddyDirectory(query: string): BuddyPerson[] {
  const q = query.trim().toLowerCase().replace(/^@+/, "");
  if (!q) return [...MOCK_BUDDY_USERS];

  return MOCK_BUDDY_USERS.filter((user) => {
    return (
      user.name.toLowerCase().includes(q) ||
      user.username.toLowerCase().includes(q) ||
      user.email?.toLowerCase().includes(q)
    );
  });
}

export function isCurrentUserPerson(
  person: Pick<BuddyPerson, "email" | "username">,
  current?: { email?: string | null; username?: string | null } | null,
): boolean {
  if (!current) return false;
  const email = current.email?.trim().toLowerCase();
  const username = current.username ? normalizeUsername(current.username) : "";
  if (email && person.email && normalizeBuddyEmail(person.email) === email) {
    return true;
  }
  if (username && normalizeUsername(person.username) === username) return true;
  return false;
}

export function formatStreakBadge(days: number): string {
  if (days <= 0) return "0-day";
  return `${days}-day`;
}

export function buddyStatusLabel(status: BuddyTrainingStatus): string {
  if (status === "completed") return "Completed today";
  if (status === "in_progress") return "In progress";
  return "Not started";
}

export function buddyStatusEmoji(status: BuddyTrainingStatus): string {
  if (status === "completed") return "✅";
  if (status === "in_progress") return "⌛";
  return "○";
}

export function formatTimeAgo(date: Date | string, now: Date = new Date()): string {
  const then = new Date(date);
  const diffMs = Math.max(0, now.getTime() - then.getTime());
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "1 day ago";
  if (days < 7) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  if (weeks === 1) return "1 week ago";
  if (days < 30) return `${weeks} weeks ago`;
  const months = Math.floor(days / 30);
  return months <= 1 ? "1 month ago" : `${months} months ago`;
}

export const BUDDY_YOUR_RECORD_LIMIT = 3;

export type RecordsFromSessionsOptions = {
  ownerUserId?: string | null;
  limit?: number;
  cloudRecords?: BuddyRecord[];
};

function yourRecordId(ownerUserId: string | null | undefined, exercise: string): string {
  const owner = ownerUserId?.trim();
  return `${owner || "you"}:${exercise}`;
}

function overlayCloudReactions(
  records: BuddyRecord[],
  cloudRecords: BuddyRecord[] | undefined,
): BuddyRecord[] {
  if (!cloudRecords?.length) return records;
  const byId = new Map(cloudRecords.map((record) => [record.id, record]));
  const byExercise = new Map(
    cloudRecords.map((record) => [record.exercise.toLowerCase(), record]),
  );
  return records.map((record) => {
    const cloud =
      byId.get(record.id) ?? byExercise.get(record.exercise.toLowerCase());
    if (!cloud) return record;
    return { ...record, reactions: cloud.reactions };
  });
}

export function recordsFromSessions(
  sessions: Session[],
  now: Date = new Date(),
  options: RecordsFromSessionsOptions = {},
): BuddyRecord[] {
  const { ownerUserId, limit = BUDDY_YOUR_RECORD_LIMIT, cloudRecords } = options;
  const records = rankedPersonalRecords(sessions)
    .slice(0, limit)
    .map(([name, pr]): BuddyRecord => ({
      id: yourRecordId(ownerUserId, name),
      owner: "you",
      exercise: name,
      primary: formatPRPrimary(name, pr),
      ago: formatTimeAgo(pr.date, now),
      reactions: [] as BuddyReaction[],
    }));
  return overlayCloudReactions(records, cloudRecords);
}

export function nextNudgeLabel(used: number, limit = DAILY_NUDGE_LIMIT): string {
  const next = Math.min(used + 1, limit);
  return `Nudge ${next}/${limit}`;
}

export function nudgesLeft(used: number, limit = DAILY_NUDGE_LIMIT): number {
  return Math.max(0, limit - used);
}

export type WeekSessionRow = {
  id: "you" | "buddy";
  label: string;
  count: number;
  place: 1 | 2;
  gold: boolean;
};

export function rankWeekSessions(
  yourCount: number,
  buddyCount: number,
  buddyName: string,
): WeekSessionRow[] {
  if (yourCount === buddyCount) {
    return [
      { id: "you", label: "You", count: yourCount, place: 1, gold: true },
      { id: "buddy", label: buddyName, count: buddyCount, place: 1, gold: true },
    ];
  }

  const youLeads = yourCount > buddyCount;
  return [
    {
      id: youLeads ? "you" : "buddy",
      label: youLeads ? "You" : buddyName,
      count: youLeads ? yourCount : buddyCount,
      place: 1,
      gold: true,
    },
    {
      id: youLeads ? "buddy" : "you",
      label: youLeads ? buddyName : "You",
      count: youLeads ? buddyCount : yourCount,
      place: 2,
      gold: false,
    },
  ];
}
