import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  buddyHomeFromApi,
  buddyStateFromApi,
  createBuddyInvite,
  getBuddy,
  getBuddyHome,
  nudgeBuddy,
  personFromApi,
  cheerBuddyActivity,
  getBuddyActivity,
  registerBuddyPushToken,
  searchBuddies,
  setBuddyPresence,
  toggleBuddyRecordReaction,
} from "../buddy";
import { clearAuthTokens, setAuthTokens } from "../tokenStorage";
import type { BuddyPersonPublic } from "../types/buddy";

const fetchMock = jest.fn<typeof fetch>();

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const publicDave: BuddyPersonPublic = {
  id: "user-dave",
  name: "Dave",
  username: "davefitness",
  avatar_id: "toned-avatar-01",
  goals: ["build-muscle"],
  experience: "intermediate",
  frequency: "5-6x",
  invited_you: false,
};

describe("buddy api", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await clearAuthTokens();
    await setAuthTokens({ accessToken: "test-token" });
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("maps the public card and never copies email", () => {
    const person = personFromApi({
      ...publicDave,
      email: "dave@example.com",
    } as BuddyPersonPublic);

    expect(person).toEqual({
      id: "user-dave",
      name: "Dave",
      username: "davefitness",
      avatarId: "toned-avatar-01",
      goals: ["build-muscle"],
      experience: "intermediate",
      frequency: "5-6x",
      invitedYou: false,
    });
    expect(person).not.toHaveProperty("email");
  });

  it("maps invite state including declined notice", () => {
    expect(
      buddyStateFromApi({
        status: "outgoing",
        person: publicDave,
        invite_id: "inv-1",
        declined_notice: true,
      }),
    ).toEqual({
      status: "outgoing",
      person: expect.objectContaining({ id: "user-dave", username: "davefitness" }),
      inviteId: "inv-1",
      declinedNotice: true,
    });
  });

  it("searches users without leaking email on the wire mapping", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        users: [{ ...publicDave, email: "secret@example.com" }],
      }),
    );

    const result = await searchBuddies("dave");

    expect(result.users).toHaveLength(1);
    expect(result.users[0]).not.toHaveProperty("email");
    expect(String(fetchMock.mock.calls[0][0])).toContain("/buddies/search?q=dave");
    expect(String(fetchMock.mock.calls[0][0])).not.toContain("/api/v1/api/v1/");
  });

  it("loads buddy state and sends an invite by username", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        status: "none",
        person: null,
        invite_id: null,
        declined_notice: false,
      }),
    );
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        status: "outgoing",
        person: publicDave,
        invite_id: "inv-1",
        declined_notice: false,
      }),
    );

    const empty = await getBuddy();
    expect(empty.status).toBe("none");
    expect(empty.person).toBeNull();

    const invited = await createBuddyInvite({ username: "davefitness" });
    expect(invited.status).toBe("outgoing");
    expect(invited.person?.id).toBe("user-dave");

    const [inviteUrl, inviteInit] = fetchMock.mock.calls[1];
    expect(String(inviteUrl)).toContain("/buddy/invites");
    expect(inviteInit?.method).toBe("POST");
    expect(JSON.parse(String(inviteInit?.body))).toEqual({
      username: "davefitness",
    });
  });

  it("maps paired home and never copies email", () => {
    const home = buddyHomeFromApi({
      person: {
        ...publicDave,
        email: "secret@example.com",
      } as BuddyPersonPublic,
      training_status: "in_progress",
      session_label: "Upper Body",
      updated_at: "2026-08-31T15:00:00.000Z",
      streak_days: 7,
      your_week_sessions: 2,
      buddy_week_sessions: 3,
      your_records: [],
      buddy_records: [
        {
          id: "buddy:dave:squat",
          owner: "buddy",
          exercise: "Back Squat",
          primary: "125kg",
          achieved_on: "2026-08-24",
          ago: "1 week ago",
          reactions: ["fire"],
        },
      ],
      nudges_used: 1,
      nudges_left: 2,
      nudge_limit: 3,
    });

    expect(home.person).not.toHaveProperty("email");
    expect(home).toMatchObject({
      trainingStatus: "in_progress",
      sessionLabel: "Upper Body",
      streakDays: 7,
      buddyWeekSessions: 3,
      nudgesUsed: 1,
      nudgeLimit: 3,
    });
    expect(home.buddyRecords[0]).toEqual({
      id: "buddy:dave:squat",
      owner: "buddy",
      exercise: "Back Squat",
      primary: "125kg",
      ago: "1 week ago",
      reactions: ["fire"],
    });
  });

  it("loads home and posts presence", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        person: publicDave,
        training_status: "not_started",
        session_label: "",
        updated_at: null,
        streak_days: 0,
        your_week_sessions: 0,
        buddy_week_sessions: 0,
        your_records: [],
        buddy_records: [],
        nudges_used: 0,
        nudges_left: 3,
        nudge_limit: 3,
      }),
    );
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        person: publicDave,
        training_status: "in_progress",
        session_label: "Upper Body",
        updated_at: "2026-08-31T15:00:00.000Z",
        streak_days: 0,
        your_week_sessions: 0,
        buddy_week_sessions: 0,
        your_records: [],
        buddy_records: [],
        nudges_used: 0,
        nudges_left: 3,
        nudge_limit: 3,
      }),
    );

    const home = await getBuddyHome();
    expect(home.trainingStatus).toBe("not_started");
    expect(String(fetchMock.mock.calls[0][0])).toContain("/buddy/home");

    const presence = await setBuddyPresence("started", "Upper Body");
    expect(presence.trainingStatus).toBe("in_progress");
    const [url, init] = fetchMock.mock.calls[1];
    expect(String(url)).toContain("/buddy/presence");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      status: "started",
      session_label: "Upper Body",
    });
  });

  it("posts a nudge", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ used: 1, left: 2, limit: 3 }));

    const result = await nudgeBuddy();

    expect(result).toEqual({ used: 1, left: 2, limit: 3 });
    expect(String(fetchMock.mock.calls[0][0])).toContain("/buddy/nudge");
    expect(fetchMock.mock.calls[0][1]?.method).toBe("POST");
  });

  it("loads activity and cheers a completed workout", async () => {
    const activityId = "completed:dave:2026-08-31";
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        items: [
          {
            id: activityId,
            section: "today",
            time_label: "3:10 PM",
            kind: "completed",
            title: "Dave completed Upper Body",
            detail: "2 exercises · 2 sets",
            can_cheer: true,
            cheered: false,
          },
        ],
      }),
    );
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ id: activityId, cheered: true }),
    );

    const feed = await getBuddyActivity();
    expect(feed.items).toEqual([
      {
        id: activityId,
        section: "today",
        timeLabel: "3:10 PM",
        kind: "completed",
        title: "Dave completed Upper Body",
        detail: "2 exercises · 2 sets",
        canCheer: true,
        cheered: false,
      },
    ]);
    expect(String(fetchMock.mock.calls[0][0])).toContain("/buddy/activity");

    const cheer = await cheerBuddyActivity(activityId);
    expect(cheer).toEqual({ id: activityId, cheered: true });
    expect(String(fetchMock.mock.calls[1][0])).toContain(
      `/buddy/activity/${encodeURIComponent(activityId)}/cheer`,
    );
    expect(fetchMock.mock.calls[1][1]?.method).toBe("POST");
  });

  it("posts the push token under /buddy/push-token", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "ok" }));

    await registerBuddyPushToken("ExponentPushToken[abc]");

    expect(String(fetchMock.mock.calls[0][0])).toContain("/buddy/push-token");
    expect(String(fetchMock.mock.calls[0][0])).not.toContain("/api/v1/api/v1/");
  });

  it("encodes record ids when toggling a reaction", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ id: "u1:Bench Press", reactions: ["fire"] }),
    );

    const result = await toggleBuddyRecordReaction("u1:Bench Press", "fire");

    expect(result).toEqual({
      id: "u1:Bench Press",
      reactions: ["fire"],
    });
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      `/buddy/records/${encodeURIComponent("u1:Bench Press")}/reactions`,
    );
    expect(fetchMock.mock.calls[0][1]?.method).toBe("PUT");
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      reaction: "fire",
    });
  });
});
