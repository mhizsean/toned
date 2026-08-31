import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  buddyStateFromApi,
  createBuddyInvite,
  getBuddy,
  personFromApi,
  registerBuddyPushToken,
  searchBuddies,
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

    await toggleBuddyRecordReaction("u1:Bench Press", "fire");

    expect(String(fetchMock.mock.calls[0][0])).toContain(
      `/buddy/records/${encodeURIComponent("u1:Bench Press")}/reactions`,
    );
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      reaction: "fire",
    });
  });
});
