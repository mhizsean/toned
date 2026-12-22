import { describe, expect, it } from "@jest/globals";
import type { BuddyPerson } from "../../types/buddy";
import {
  buddyCardCopy,
  buddyExperienceLabel,
  buddyFirstName,
  buddyFrequencyLabel,
  buddyPrimaryGoalLabel,
  buddyPlanMeta,
  buddyStatusLabel,
  buddyUtcDayKey,
  incomingBuddyNudgesToday,
  canStartBuddyInvite,
  formatTimeAgo,
  isCurrentUserPerson,
  nextNudgeLabel,
  rankWeekSessions,
  recordsFromSessions,
} from "../buddy";

const dave: BuddyPerson = {
  id: "dave",
  name: "Dave",
  username: "davefitness",
  email: "dave@example.com",
  goals: ["build-muscle"],
  experience: "intermediate",
  frequency: "5-6x",
};

describe("buddy helpers", () => {
  it("only allows a new invite when the user has no buddy thread", () => {
    expect(canStartBuddyInvite("none")).toBe(true);
    expect(canStartBuddyInvite("outgoing")).toBe(false);
    expect(canStartBuddyInvite("incoming")).toBe(false);
    expect(canStartBuddyInvite("active")).toBe(false);
  });

  it("uses the first name for invite copy", () => {
    expect(buddyFirstName("Dave")).toBe("Dave");
    expect(buddyFirstName("Alex Rivera")).toBe("Alex");
  });

  it("keeps Join-in-working-out copy on the invitee card only", () => {
    const dave = { name: "Dave", username: "davefitness" };
    expect(buddyCardCopy("outgoing", dave)).toEqual({
      waiting: "Waiting for @davefitness to accept your invite",
      headline: "You invited Dave to be your buddy",
    });
    expect(buddyCardCopy("incoming", dave)).toEqual({
      waiting: "Dave wants to be your workout buddy",
      headline: "Join Dave in working out",
    });
    expect(buddyCardCopy("outgoing", { name: "Sam", username: "" })).toEqual({
      waiting: "Waiting for Sam to accept your invite",
      headline: "You invited Sam to be your buddy",
    });
  });

  it("labels training status and nudge counts", () => {
    expect(buddyStatusLabel("in_progress")).toBe("In progress");
    expect(buddyStatusLabel("completed")).toBe("Completed today");
    expect(buddyStatusLabel("not_started")).toBe("Not started");
    expect(buddyPlanMeta("not_started", "Upper Body", "")).toBe(
      "Today · Upper Body",
    );
    expect(buddyPlanMeta("not_started", "Rest day", "")).toBe("Rest day today");
    expect(buddyPlanMeta("in_progress", "Upper Body", "45 min ago")).toBe(
      "Upper Body · 45 min ago",
    );
    expect(
      incomingBuddyNudgesToday([
        {
          id: "nudge:1",
          section: "today",
          timeLabel: "5:00 PM",
          kind: "nudge",
          title: "Dave nudged you",
        },
        {
          id: "nudge:2",
          section: "today",
          timeLabel: "4:00 PM",
          kind: "nudge",
          title: "You nudged Dave",
        },
      ]).map((item) => item.id),
    ).toEqual(["nudge:1"]);
    expect(nextNudgeLabel(0)).toBe("Nudge 1/3");
    expect(nextNudgeLabel(2)).toBe("Nudge 3/3");
    expect(nextNudgeLabel(3)).toBe("Nudge 3/3");
    expect(buddyUtcDayKey(new Date("2026-08-31T23:30:00.000Z"))).toBe(
      "2026-08-31",
    );
  });

  it("gives gold to the higher weekly session count", () => {
    expect(rankWeekSessions(5, 3, "Dave")).toEqual([
      { id: "you", label: "You", count: 5, place: 1, gold: true },
      { id: "buddy", label: "Dave", count: 3, place: 2, gold: false },
    ]);
    expect(rankWeekSessions(1, 1, "Dave")[0]?.gold).toBe(true);
    expect(rankWeekSessions(1, 1, "Dave")[1]?.gold).toBe(true);
  });

  it("builds Your Records from local sessions and overlays cloud reactions", () => {
    const now = new Date("2026-06-17T12:00:00.000Z");
    const sessions = [
      {
        id: "1",
        date: "2026-06-10T10:00:00.000Z",
        exercises: [
          { name: "Hip Thrust (Barbell)", sets: [{ weight: 100, reps: 5 }] },
          { name: "Push-Up", sets: [{ weight: 0, reps: 20 }] },
          { name: "Jump Rope", sets: [{ weight: 0, reps: 45 }] },
          { name: "Bench Press", sets: [{ weight: 80, reps: 5 }] },
        ],
      },
    ];

    const records = recordsFromSessions(sessions, now, {
      ownerUserId: "user-1",
      cloudRecords: [
        {
          id: "user-1:Hip Thrust (Barbell)",
          owner: "you",
          exercise: "Hip Thrust (Barbell)",
          primary: "90kg",
          ago: "stale",
          reactions: ["fire"],
        },
        {
          id: "user-1:Cloud Only",
          owner: "you",
          exercise: "Cloud Only",
          primary: "200kg",
          ago: "1 day ago",
          reactions: ["clap"],
        },
      ],
    });

    expect(records.map((record) => record.exercise)).toEqual([
      "Hip Thrust (Barbell)",
      "Bench Press",
      "Jump Rope",
    ]);
    expect(records[0]).toMatchObject({
      id: "user-1:Hip Thrust (Barbell)",
      owner: "you",
      primary: "100kg",
      ago: "1 week ago",
      reactions: ["fire"],
    });
    expect(records.some((record) => record.exercise === "Cloud Only")).toBe(false);
  });

  it("formats relative timestamps", () => {
    const now = new Date("2026-08-31T12:00:00.000Z");
    expect(formatTimeAgo("2026-08-31T11:15:00.000Z", now)).toBe("45 min ago");
    expect(formatTimeAgo("2026-08-24T12:00:00.000Z", now)).toBe("1 week ago");
  });

  it("labels public-card profile ids", () => {
    expect(buddyPrimaryGoalLabel(dave)).toBe("Build Muscle");
    expect(buddyExperienceLabel(dave)).toBe("Intermediate");
    expect(buddyFrequencyLabel(dave)).toBe("5-6 days / week");
    expect(buddyPrimaryGoalLabel({ goals: [] })).toBe("—");
  });

  it("detects the current user by email or username", () => {
    expect(
      isCurrentUserPerson(dave, { email: "dave@example.com", username: "x" }),
    ).toBe(true);
    expect(
      isCurrentUserPerson(dave, { email: "me@example.com", username: "davefitness" }),
    ).toBe(true);
    expect(
      isCurrentUserPerson(dave, { email: "me@example.com", username: "rita" }),
    ).toBe(false);
  });
});
