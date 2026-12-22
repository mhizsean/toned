import {
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  acceptBuddyInvite,
  blockBuddy,
  cancelBuddyInvite,
  cheerBuddyActivity,
  createBuddyInvite,
  declineBuddyInvite,
  getBuddy,
  getBuddyActivity,
  getBuddyHome,
  nudgeBuddy,
  removeBuddy,
  searchBuddies,
  toggleBuddyRecordReaction,
} from "../../api/buddy";
import { ApiError } from "../../api/errors";
import { ThemeProvider } from "../../context/ThemeContext";
import { useBuddyStore } from "../../store/buddyStore";
import { useProfileStore } from "../../store/profileStore";
import { useWorkoutStore } from "../../store/workoutStore";
import type { BuddyActivityItem, BuddyHome, BuddyPerson, BuddyState } from "../../types/buddy";
import { EMPTY_PROFILE } from "../../types/profile";
import { promptSignIn } from "../../utils/alerts";
import BuddyScreen from "../buddy";

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: ({ name }: { name: string }) =>
      React.createElement(Text, null, name),
  };
});

jest.mock("expo-router", () => {
  const React = require("react");
  return {
    useFocusEffect: (callback: () => void) => {
      React.useEffect(() => callback(), [callback]);
    },
    router: { push: jest.fn() },
  };
});

jest.mock("../../api/buddy", () => ({
  searchBuddies: jest.fn(async () => ({ users: [] })),
  getBuddy: jest.fn(),
  getBuddyHome: jest.fn(),
  getBuddyActivity: jest.fn(),
  nudgeBuddy: jest.fn(),
  cheerBuddyActivity: jest.fn(),
  toggleBuddyRecordReaction: jest.fn(),
  createBuddyInvite: jest.fn(),
  cancelBuddyInvite: jest.fn(),
  acceptBuddyInvite: jest.fn(),
  declineBuddyInvite: jest.fn(),
  removeBuddy: jest.fn(),
  blockBuddy: jest.fn(),
}));

jest.mock("../../utils/alerts", () => {
  const actual = jest.requireActual("../../utils/alerts") as object;
  return {
    ...actual,
    promptSignIn: jest.fn(() => true),
    confirmDestructive: jest.fn(({ onConfirm }: { onConfirm: () => void }) =>
      onConfirm(),
    ),
  };
});

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderBuddy() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <BuddyScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

function noneState(overrides: Partial<BuddyState> = {}): BuddyState {
  return {
    status: "none",
    person: null,
    inviteId: null,
    declinedNotice: false,
    ...overrides,
  };
}

function homeFor(
  person: BuddyPerson,
  overrides: Partial<BuddyHome> = {},
): BuddyHome {
  return {
    person,
    trainingStatus: "not_started",
    sessionLabel: "",
    updatedAt: null,
    streakDays: 0,
    yourWeekSessions: 0,
    buddyWeekSessions: 0,
    yourRecords: [],
    buddyRecords: [],
    nudgesUsed: 0,
    nudgesLeft: 3,
    nudgeLimit: 3,
    ...overrides,
  };
}

const ALEX_PRESS: BuddyHome["buddyRecords"][number] = {
  id: "buddy:alex:press",
  owner: "buddy",
  exercise: "Bench Press",
  primary: "70kg",
  ago: "5 days ago",
  reactions: [],
};

const DAVE_COMPLETED: BuddyActivityItem = {
  id: "completed:dave:today",
  section: "today",
  timeLabel: "3:10 PM",
  kind: "completed",
  title: "Dave completed Upper Body",
  detail: "5 exercises · 45 min",
  canCheer: true,
  cheered: false,
};

const YOU_NUDGED_DAVE: BuddyActivityItem = {
  id: "nudge:dave-1",
  section: "today",
  timeLabel: "5:04 PM",
  kind: "nudge",
  title: "You nudged Dave",
};

const DAVE_NUDGED_YOU: BuddyActivityItem = {
  id: "nudge:dave-in",
  section: "today",
  timeLabel: "1:12 PM",
  kind: "nudge",
  title: "Dave nudged you",
};

const DAVE_SQUAT: BuddyHome["buddyRecords"][number] = {
  id: "buddy:dave:squat",
  owner: "buddy",
  exercise: "Back Squat",
  primary: "125kg",
  ago: "1 week ago",
  reactions: ["fire"],
};

const dave: BuddyPerson = {
  id: "dave",
  name: "Dave",
  username: "davefitness",
  avatarId: null,
  goals: ["build-muscle"],
  experience: "intermediate",
  frequency: "5-6x",
};
const rita: BuddyPerson = {
  id: "rita",
  name: "Rita",
  username: "rita",
  avatarId: null,
  goals: ["tone-up"],
  experience: "beginner",
  frequency: "3-4x",
};
const alex: BuddyPerson = {
  id: "alex",
  name: "Alex",
  username: "alex",
  avatarId: null,
  goals: ["general-fitness"],
  experience: "intermediate",
  frequency: "3-4x",
  invitedYou: true,
};

describe("BuddyScreen", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    useBuddyStore.getState().reset();
    useWorkoutStore.setState({ sessions: [] });
    useProfileStore.setState({
      isSignedIn: true,
      loaded: true,
      profile: {
        ...EMPTY_PROFILE,
        id: "user-1",
        name: "Sean",
        username: "seanseun",
        email: "sean@example.com",
      },
    });
    (promptSignIn as jest.MockedFunction<typeof promptSignIn>).mockReturnValue(
      true,
    );
    jest.mocked(searchBuddies).mockResolvedValue({ users: [] });
    jest.mocked(getBuddy).mockResolvedValue(noneState());
    jest.mocked(nudgeBuddy).mockResolvedValue({ used: 1, left: 2, limit: 3 });
    jest.mocked(cheerBuddyActivity).mockResolvedValue({
      id: DAVE_COMPLETED.id,
      cheered: true,
    });
    jest.mocked(getBuddyActivity).mockResolvedValue({ items: [] });
    jest.mocked(toggleBuddyRecordReaction).mockResolvedValue({
      id: DAVE_SQUAT.id,
      reactions: ["fire", "clap"],
    });
    jest.mocked(getBuddyHome).mockImplementation(async () => {
      const person = useBuddyStore.getState().person ?? dave;
      return homeFor(
        person,
        person.id === "alex" ? { buddyRecords: [ALEX_PRESS] } : {},
      );
    });
  });

  it("shows an error and retry when GET /buddy fails", async () => {
    jest
      .mocked(getBuddy)
      .mockRejectedValueOnce(new ApiError(503, "Could not fetch auth signing keys"))
      .mockResolvedValueOnce(noneState());
    renderBuddy();

    await waitFor(() => {
      expect(screen.getByTestId("buddy-load-error")).toBeTruthy();
    });
    expect(screen.getByText("Couldn't load buddy")).toBeTruthy();
    expect(screen.getByText("Could not fetch auth signing keys")).toBeTruthy();
    expect(screen.queryByTestId("buddy-empty")).toBeNull();
    expect(screen.queryByTestId("buddy-invite")).toBeNull();

    fireEvent.press(screen.getByTestId("buddy-load-error-retry"));
    await waitFor(() => {
      expect(screen.getByTestId("buddy-empty")).toBeTruthy();
    });
    expect(getBuddy).toHaveBeenCalledTimes(2);
  });

  it("shows an error and retry when paired home fails to load", async () => {
    jest.mocked(getBuddy).mockResolvedValue({
      status: "active",
      person: dave,
      inviteId: null,
      declinedNotice: false,
    });
    jest
      .mocked(getBuddyHome)
      .mockRejectedValueOnce(new ApiError(503, "Buddy home unavailable"))
      .mockResolvedValueOnce(homeFor(dave));
    renderBuddy();

    await waitFor(() => {
      expect(screen.getByTestId("buddy-home-error")).toBeTruthy();
    });
    expect(screen.getByText("Buddy home unavailable")).toBeTruthy();
    expect(screen.queryByTestId("buddy-home-loading")).toBeNull();
    expect(screen.queryByTestId("buddy-active")).toBeNull();

    fireEvent.press(screen.getByTestId("buddy-home-error-retry"));
    await waitFor(() => {
      expect(screen.getByTestId("buddy-active")).toBeTruthy();
    });
  });

  it("shows the empty invite state", async () => {
    renderBuddy();

    await waitFor(() => {
      expect(screen.getByTestId("buddy-empty")).toBeTruthy();
    });
    expect(screen.getByTestId("buddy-screen")).toBeTruthy();
    expect(screen.getByText("FIND A WORKOUT BUDDY")).toBeTruthy();
    expect(screen.getByText("Invite a friend to be your buddy")).toBeTruthy();
    expect(screen.getByText("You can only have 1 buddy at a time")).toBeTruthy();
    expect(screen.getByTestId("buddy-invite")).toBeTruthy();
    expect(screen.getByText("Search for users")).toBeTruthy();
  });

  it("asks guests to sign in before inviting", () => {
    useProfileStore.setState({ isSignedIn: false, profile: null });
    (promptSignIn as jest.MockedFunction<typeof promptSignIn>).mockReturnValue(
      false,
    );
    renderBuddy();

    fireEvent.press(screen.getByTestId("buddy-invite"));
    expect(promptSignIn).toHaveBeenCalled();
    expect(screen.queryByTestId("buddy-invite-sheet")).toBeNull();
  });

  it("sends an email invite and shows the pending card", async () => {
    jest.mocked(createBuddyInvite).mockResolvedValue({
      status: "outgoing",
      person: dave,
      inviteId: "inv-1",
      declinedNotice: false,
    });
    renderBuddy();
    await waitFor(() => screen.getByTestId("buddy-invite"));

    fireEvent.press(screen.getByTestId("buddy-invite"));
    fireEvent.changeText(
      screen.getByTestId("buddy-invite-email-input"),
      "dave@example.com",
    );
    fireEvent.press(screen.getByTestId("buddy-send-email-invite"));

    await waitFor(() => {
      expect(createBuddyInvite).toHaveBeenCalledWith({
        email: "dave@example.com",
      });
      expect(screen.getByText("BUDDY REQUEST PENDING")).toBeTruthy();
    });
    expect(screen.getByText("Dave")).toBeTruthy();
    expect(screen.getByText("@davefitness")).toBeTruthy();
    expect(
      screen.getByText("Waiting for @davefitness to accept your invite"),
    ).toBeTruthy();
    expect(screen.getByText("You invited Dave to be your buddy")).toBeTruthy();
    expect(screen.queryByText("Join Dave in working out")).toBeNull();
    expect(screen.getByText("Build Muscle")).toBeTruthy();
    expect(screen.getByText("Cancel invite")).toBeTruthy();
    expect(useBuddyStore.getState().status).toBe("outgoing");
  });

  it("searches users and sends an invite", async () => {
    jest.mocked(searchBuddies).mockResolvedValue({ users: [rita] });
    jest.mocked(createBuddyInvite).mockResolvedValue({
      status: "outgoing",
      person: rita,
      inviteId: "inv-rita",
      declinedNotice: false,
    });
    renderBuddy();
    await waitFor(() => screen.getByTestId("buddy-search-users"));

    fireEvent.press(screen.getByTestId("buddy-search-users"));
    fireEvent.changeText(screen.getByTestId("buddy-search-input-input"), "rita");
    await waitFor(() => {
      expect(screen.getByTestId("buddy-result-rita")).toBeTruthy();
    });
    fireEvent.press(screen.getByTestId("buddy-result-rita"));

    await waitFor(() => {
      expect(createBuddyInvite).toHaveBeenCalledWith({ username: "rita" });
      expect(screen.getByText("Rita")).toBeTruthy();
    });
    expect(screen.getByText("@rita")).toBeTruthy();
    expect(useBuddyStore.getState().status).toBe("outgoing");
  });

  it("cancels an outgoing invite", async () => {
    jest.mocked(getBuddy).mockResolvedValue({
      status: "outgoing",
      person: dave,
      inviteId: "inv-1",
      declinedNotice: false,
    });
    jest.mocked(cancelBuddyInvite).mockResolvedValue(noneState());
    renderBuddy();

    await waitFor(() => screen.getByTestId("buddy-cancel-invite"));
    fireEvent.press(screen.getByTestId("buddy-cancel-invite"));
    await waitFor(() => {
      expect(cancelBuddyInvite).toHaveBeenCalledWith("inv-1");
      expect(screen.getByTestId("buddy-empty")).toBeTruthy();
    });
    expect(useBuddyStore.getState().status).toBe("none");
  });

  it("shows an incoming invite from GET /buddy", async () => {
    jest.mocked(getBuddy).mockResolvedValue({
      status: "incoming",
      person: { ...alex, invitedYou: true },
      inviteId: "inv-alex",
      declinedNotice: false,
    });
    renderBuddy();

    await waitFor(() => {
      expect(screen.getByText("BUDDY INVITE")).toBeTruthy();
    });
    expect(screen.getByText("Alex")).toBeTruthy();
    expect(screen.getByText("Alex wants to be your workout buddy")).toBeTruthy();
    expect(screen.getByText("Join Alex in working out")).toBeTruthy();
    expect(screen.getByTestId("buddy-accept-invite")).toBeTruthy();
    expect(screen.getByTestId("buddy-decline-invite")).toBeTruthy();
    expect(useBuddyStore.getState().status).toBe("incoming");
  });

  it("accepts an incoming invite and shows the active buddy home", async () => {
    jest.mocked(getBuddy).mockResolvedValue({
      status: "incoming",
      person: { ...alex, invitedYou: true },
      inviteId: "inv-alex",
      declinedNotice: false,
    });
    jest.mocked(acceptBuddyInvite).mockResolvedValue({
      status: "active",
      person: alex,
      inviteId: null,
      declinedNotice: false,
    });
    renderBuddy();

    await waitFor(() => screen.getByTestId("buddy-accept-invite"));
    fireEvent.press(screen.getByTestId("buddy-accept-invite"));

    await waitFor(() => {
      expect(acceptBuddyInvite).toHaveBeenCalledWith("inv-alex");
      expect(screen.getByText("YOUR BUDDY")).toBeTruthy();
    });
    expect(screen.getByTestId("buddy-active")).toBeTruthy();
    expect(screen.getByTestId("buddy-status-card")).toBeTruthy();
    expect(screen.getByTestId("buddy-training-status")).toHaveTextContent(
      "○ Not started",
    );
    expect(screen.getByText("Leaderboard")).toBeTruthy();
    fireEvent.press(screen.getByTestId("buddy-view-leaderboard"));
    expect(screen.getByTestId("buddy-week-sessions")).toBeTruthy();
    expect(screen.getByText("Alex's Records")).toBeTruthy();
    expect(screen.queryByTestId("buddy-invite")).toBeNull();
    expect(await useBuddyStore.getState().invite({ username: "davefitness" })).toBe(
      false,
    );
  });

  it("shows today's planned session before the buddy starts", async () => {
    jest.mocked(getBuddy).mockResolvedValue({
      status: "active",
      person: dave,
      inviteId: null,
      declinedNotice: false,
    });
    jest.mocked(getBuddyHome).mockResolvedValue(
      homeFor(dave, {
        trainingStatus: "not_started",
        sessionLabel: "Upper Body",
      }),
    );
    renderBuddy();

    await waitFor(() => screen.getByTestId("buddy-status-card"));
    expect(screen.getByTestId("buddy-training-status")).toHaveTextContent(
      "○ Not started",
    );
    expect(screen.getByText("Today · Upper Body")).toBeTruthy();
  });

  it("shows an in-app banner when the buddy nudged you", async () => {
    jest.mocked(getBuddy).mockResolvedValue({
      status: "active",
      person: dave,
      inviteId: null,
      declinedNotice: false,
    });
    jest.mocked(getBuddyHome).mockResolvedValue(homeFor(dave));
    jest.mocked(getBuddyActivity).mockResolvedValue({
      items: [DAVE_NUDGED_YOU],
    });
    renderBuddy();

    await waitFor(() => {
      expect(screen.getByTestId("buddy-incoming-nudge")).toBeTruthy();
    });
    expect(screen.getByText("Dave nudged you to train")).toBeTruthy();
    expect(screen.getByTestId("buddy-activity-unseen")).toBeTruthy();

    fireEvent.press(screen.getByTestId("buddy-view-activity"));
    await waitFor(() => {
      expect(screen.getByText("Buddy Activity")).toBeTruthy();
    });
    fireEvent.press(screen.getByTestId("buddy-activity-close"));
    expect(screen.queryByTestId("buddy-activity-unseen")).toBeNull();
    expect(screen.getByTestId("buddy-incoming-nudge")).toBeTruthy();
  });

  it("shows in-progress status, nudges, activity, and reactions for Dave", async () => {
    jest.mocked(getBuddy).mockResolvedValue({
      status: "active",
      person: dave,
      inviteId: null,
      declinedNotice: false,
    });
    jest.mocked(getBuddyHome).mockResolvedValue(
      homeFor(dave, {
        trainingStatus: "in_progress",
        sessionLabel: "Upper Body",
        updatedAt: new Date(Date.now() - 45 * 60_000).toISOString(),
        streakDays: 7,
        buddyWeekSessions: 3,
        buddyRecords: [DAVE_SQUAT],
      }),
    );
    jest.mocked(getBuddyActivity).mockImplementation(async () => ({
      items:
        useBuddyStore.getState().nudgesUsed > 0
          ? [YOU_NUDGED_DAVE, DAVE_COMPLETED]
          : [DAVE_COMPLETED],
    }));
    renderBuddy();

    await waitFor(() => screen.getByTestId("buddy-status-card"));
    expect(screen.getByTestId("buddy-training-status")).toHaveTextContent(
      "⌛ In progress",
    );
    expect(screen.getByText("Upper Body · 45 min ago")).toBeTruthy();
    expect(screen.getByTestId("buddy-streak")).toHaveTextContent("🔥 7-day");
    expect(screen.getByText("💪 Nudge 1/3")).toBeTruthy();

    fireEvent.press(screen.getByTestId("buddy-nudge"));
    await waitFor(() => {
      expect(nudgeBuddy).toHaveBeenCalled();
      expect(screen.getByText("Nudge sent!")).toBeTruthy();
    });
    expect(screen.getByText("2/3 nudges left today")).toBeTruthy();
    expect(useBuddyStore.getState().nudgesUsed).toBe(1);

    fireEvent.press(screen.getByTestId("buddy-nudge-sent"));
    fireEvent.press(screen.getByTestId("buddy-view-activity"));
    await waitFor(() => {
      expect(screen.getByText("Buddy Activity")).toBeTruthy();
      expect(screen.getByText("You nudged Dave")).toBeTruthy();
    });
    expect(screen.getByText("Dave completed Upper Body")).toBeTruthy();

    fireEvent.press(screen.getByTestId(`buddy-cheer-${DAVE_COMPLETED.id}`));
    await waitFor(() => {
      expect(cheerBuddyActivity).toHaveBeenCalledWith(DAVE_COMPLETED.id);
    });
    expect(
      useBuddyStore.getState().activity.find((item) => item.id === DAVE_COMPLETED.id)
        ?.cheered,
    ).toBe(true);

    fireEvent.press(screen.getByTestId("buddy-activity-close"));
    fireEvent.press(screen.getByTestId("buddy-record-add-buddy:dave:squat"));
    fireEvent.press(screen.getByTestId("buddy-react-buddy:dave:squat-clap"));
    await waitFor(() => {
      expect(toggleBuddyRecordReaction).toHaveBeenCalledWith(
        "buddy:dave:squat",
        "clap",
      );
    });
    expect(
      useBuddyStore.getState().home?.buddyRecords.find(
        (record) => record.id === "buddy:dave:squat",
      )?.reactions,
    ).toEqual(["fire", "clap"]);
  });

  it("shows Your Records from local sessions, not a stale cloud PR", async () => {
    useWorkoutStore.setState({
      sessions: [
        {
          id: "s1",
          date: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
          exercises: [
            {
              name: "Hip Thrust (Barbell)",
              sets: [{ weight: 100, reps: 5 }],
            },
          ],
        },
      ],
    });
    jest.mocked(getBuddy).mockResolvedValue({
      status: "active",
      person: dave,
      inviteId: null,
      declinedNotice: false,
    });
    jest.mocked(getBuddyHome).mockResolvedValue(
      homeFor(dave, {
        yourRecords: [
          {
            id: "user-1:Hip Thrust (Barbell)",
            owner: "you",
            exercise: "Hip Thrust (Barbell)",
            primary: "90kg",
            ago: "1 month ago",
            reactions: ["clap"],
          },
        ],
        buddyRecords: [DAVE_SQUAT],
      }),
    );
    renderBuddy();

    await waitFor(() => screen.getByText("Your Records"));
    expect(screen.getByText("Hip Thrust (Barbell)")).toBeTruthy();
    expect(screen.getByText("100kg · 1 week ago")).toBeTruthy();
    expect(screen.queryByText("90kg · 1 month ago")).toBeNull();
    expect(
      screen.getByTestId("buddy-record-user-1:Hip Thrust (Barbell)"),
    ).toBeTruthy();
  });

  it("removes a buddy from the overflow menu", async () => {
    jest.mocked(getBuddy).mockResolvedValue({
      status: "active",
      person: dave,
      inviteId: null,
      declinedNotice: false,
    });
    jest.mocked(removeBuddy).mockResolvedValue(noneState());
    renderBuddy();

    await waitFor(() => screen.getByTestId("buddy-more"));
    fireEvent.press(screen.getByTestId("buddy-more"));
    fireEvent.press(screen.getByTestId("buddy-remove"));
    await waitFor(() => {
      expect(removeBuddy).toHaveBeenCalled();
      expect(screen.getByTestId("buddy-empty")).toBeTruthy();
    });
    expect(useBuddyStore.getState().status).toBe("none");
  });

  it("blocks a buddy from the overflow menu", async () => {
    jest.mocked(getBuddy).mockResolvedValue({
      status: "active",
      person: dave,
      inviteId: null,
      declinedNotice: false,
    });
    jest.mocked(blockBuddy).mockResolvedValue(noneState());
    renderBuddy();

    await waitFor(() => screen.getByTestId("buddy-more"));
    fireEvent.press(screen.getByTestId("buddy-more"));
    fireEvent.press(screen.getByTestId("buddy-block"));
    await waitFor(() => {
      expect(blockBuddy).toHaveBeenCalledWith(dave.id);
      expect(screen.getByTestId("buddy-empty")).toBeTruthy();
    });
  });

  it("declines an incoming invite", async () => {
    jest.mocked(getBuddy).mockResolvedValue({
      status: "incoming",
      person: { ...alex, invitedYou: true },
      inviteId: "inv-alex",
      declinedNotice: false,
    });
    jest.mocked(declineBuddyInvite).mockResolvedValue(noneState());
    renderBuddy();

    await waitFor(() => screen.getByTestId("buddy-decline-invite"));
    fireEvent.press(screen.getByTestId("buddy-decline-invite"));
    await waitFor(() => {
      expect(declineBuddyInvite).toHaveBeenCalledWith("inv-alex");
      expect(screen.getByTestId("buddy-empty")).toBeTruthy();
    });
  });

  it("shows the declined toast and can send another invite", async () => {
    jest.mocked(getBuddy).mockResolvedValue(noneState({ declinedNotice: true }));
    renderBuddy();

    await waitFor(() => {
      expect(screen.getByText("They declined your invite")).toBeTruthy();
    });
    fireEvent.press(screen.getByTestId("buddy-send-another"));
    expect(screen.getByTestId("buddy-invite-sheet")).toBeTruthy();
    expect(useBuddyStore.getState().declinedNotice).toBe(false);
  });
});
