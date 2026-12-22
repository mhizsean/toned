import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import {
  ActivityIndicator,
  Alert,
  findNodeHandle,
  RefreshControlProps,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { getErrorMessage } from "../../api/errors";
import { useTheme } from "../../context/ThemeContext";
import { DAILY_NUDGE_LIMIT } from "../../constants/buddy";
import { useBuddyStore } from "../../store/buddyStore";
import { useProfileStore } from "../../store/profileStore";
import { useWorkoutStore } from "../../store/workoutStore";
import type { BuddyPerson, BuddyReaction } from "../../types/buddy";
import { confirmDestructive } from "../../utils/alerts";
import {
  buddyFirstName,
  buddyUtcDayKey,
  formatTimeAgo,
  incomingBuddyNudgesToday,
  nudgesLeft,
  rankWeekSessions,
  recordsFromSessions,
} from "../../utils/buddy";
import BuddyActivitySheet from "./BuddyActivitySheet";
import BuddyLoadError from "./BuddyLoadError";
import BuddyMoreSheet from "./BuddyMoreSheet";
import BuddyNudgeSentModal from "./BuddyNudgeSentModal";
import BuddyRecordsList from "./BuddyRecordsList";
import BuddyStatusCard from "./BuddyStatusCard";
import BuddyWeekSessionsCard from "./BuddyWeekSessionsCard";

type Props = {
  person: BuddyPerson;
  tabBarInset: number;
  refreshControl?: ReactElement<RefreshControlProps>;
};

export default function BuddyActiveView({
  person,
  tabBarInset,
  refreshControl,
}: Props) {
  const home = useBuddyStore((state) => state.home);
  const homeFailed = useBuddyStore((state) => state.homeFailed);
  const homeError = useBuddyStore((state) => state.homeError);
  const refreshHome = useBuddyStore((state) => state.refreshHome);
  const nudgesUsed = useBuddyStore((state) => state.nudgesUsed);
  const lastNudgeAt = useBuddyStore((state) => state.lastNudgeAt);
  const nudgeDayKey = useBuddyStore((state) => state.nudgeDayKey);
  const nudgeBusy = useBuddyStore((state) => state.nudgeBusy);
  const activity = useBuddyStore((state) => state.activity);
  const sendNudge = useBuddyStore((state) => state.sendNudge);
  const reactToRecord = useBuddyStore((state) => state.reactToRecord);
  const cheerActivity = useBuddyStore((state) => state.cheerActivity);
  const refreshActivity = useBuddyStore((state) => state.refreshActivity);
  const markActivityNudgesSeen = useBuddyStore(
    (state) => state.markActivityNudgesSeen,
  );
  const unseenActivityNudgeCount = useBuddyStore(
    (state) => state.unseenActivityNudgeCount,
  );
  const removeBuddy = useBuddyStore((state) => state.removeBuddy);
  const blockBuddy = useBuddyStore((state) => state.blockBuddy);

  const { colors } = useTheme();
  const [activityOpen, setActivityOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [nudgeSent, setNudgeSent] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const weekRef = useRef<View>(null);
  const weekOffset = useRef(0);
  const [leaderboardHighlighted, setLeaderboardHighlighted] = useState(false);
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const incomingNudges = incomingBuddyNudgesToday(activity);
  const latestIncomingNudge = incomingNudges[0] ?? null;

  const sessions = useWorkoutStore((state) => state.sessions);
  const profileId = useProfileStore((state) => state.profile?.id);
  const weekRows = rankWeekSessions(
    home?.yourWeekSessions ?? 0,
    home?.buddyWeekSessions ?? 0,
    buddyFirstName(person.name),
  );
  const yourRecords = useMemo(
    () =>
      recordsFromSessions(sessions, new Date(), {
        ownerUserId: profileId,
        cloudRecords: home?.yourRecords,
      }),
    [sessions, profileId, home?.yourRecords],
  );
  const buddyRecords = home?.buddyRecords ?? [];
  const updatedAgo = home?.updatedAt ? formatTimeAgo(home.updatedAt) : "";
  const updatedLabel = lastNudgeAt
    ? `Last updated ${formatTimeAgo(lastNudgeAt)}`
    : home?.updatedAt
      ? `Last updated ${formatTimeAgo(home.updatedAt)}`
      : "";
  const nudgeLimit = DAILY_NUDGE_LIMIT;
  const todayKey = buddyUtcDayKey();
  const shownNudgesUsed = nudgeDayKey === todayKey ? nudgesUsed : 0;

  const handleNudge = () => {
    void sendNudge()
      .then((sent) => {
        if (sent) setNudgeSent(true);
      })
      .catch((error: unknown) => {
        Alert.alert(
          "Couldn't send nudge",
          getErrorMessage(error, "Please try again."),
        );
      });
  };

  const handleReact = (recordId: string, reaction: BuddyReaction) => {
    void reactToRecord(recordId, reaction).catch((error: unknown) => {
      Alert.alert(
        "Couldn't update reaction",
        getErrorMessage(error, "Please try again."),
      );
    });
  };

  const handleCheer = (activityId: string) => {
    void cheerActivity(activityId).catch((error: unknown) => {
      Alert.alert(
        "Couldn't send cheer",
        getErrorMessage(error, "Please try again."),
      );
    });
  };

  const openActivity = () => {
    setActivityOpen(true);
    void refreshActivity().then(() => markActivityNudgesSeen());
  };

  const scrollToLeaderboard = () => {
    setLeaderboardHighlighted(true);
    const scroll = scrollRef.current;
    const week = weekRef.current;
    const fallback = () => {
      scroll?.scrollTo({
        y: Math.max(0, weekOffset.current - 12),
        animated: true,
      });
    };
    const scrollNode = findNodeHandle(scroll);
    if (week && scrollNode) {
      week.measureLayout(
        scrollNode,
        (_x, y) => {
          scroll?.scrollTo({ y: Math.max(0, y - 12), animated: true });
        },
        fallback,
      );
    } else {
      fallback();
    }
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    highlightTimer.current = setTimeout(
      () => setLeaderboardHighlighted(false),
      1600,
    );
  };

  useEffect(() => {
    return () => {
      if (highlightTimer.current) clearTimeout(highlightTimer.current);
    };
  }, []);

  const runPairingAction = (action: () => Promise<void>) => {
    void action().catch((error: unknown) => {
      Alert.alert(
        "Couldn't update buddy",
        getErrorMessage(error, "Please try again."),
      );
    });
  };

  if (!home && homeFailed) {
    return (
      <ScrollView
        contentContainerStyle={s.errorScroll}
        refreshControl={refreshControl}
        testID="buddy-home-error-scroll"
      >
        <BuddyLoadError
          message={homeError ?? "Check your connection and try again."}
          onRetry={() => {
            void refreshHome();
          }}
          testID="buddy-home-error"
        />
      </ScrollView>
    );
  }

  if (!home) {
    return (
      <View style={s.loading} testID="buddy-home-loading">
        <ActivityIndicator color={colors.amber} />
      </View>
    );
  }

  return (
    <>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[s.scroll, { paddingBottom: tabBarInset }]}
        refreshControl={refreshControl}
        testID="buddy-active"
      >
        <BuddyStatusCard
          person={person}
          trainingStatus={home.trainingStatus}
          sessionLabel={home.sessionLabel}
          updatedAgo={updatedAgo}
          streakDays={home.streakDays}
          nudgesUsed={shownNudgesUsed}
          nudgeLimit={nudgeLimit}
          nudgeDisabled={
            nudgeBusy || nudgesLeft(shownNudgesUsed, nudgeLimit) <= 0
          }
          onNudge={handleNudge}
          onMore={() => setMoreOpen(true)}
          onViewActivity={openActivity}
          onViewLeaderboard={scrollToLeaderboard}
          incomingNudgeLabel={
            latestIncomingNudge
              ? `${latestIncomingNudge.title} to train`
              : null
          }
          activityHasUnseen={unseenActivityNudgeCount > 0}
        />

        <View
          ref={weekRef}
          collapsable={false}
          onLayout={(event) => {
            weekOffset.current = event.nativeEvent.layout.y;
          }}
        >
          <BuddyWeekSessionsCard
            rows={weekRows}
            updatedLabel={updatedLabel}
            highlighted={leaderboardHighlighted}
          />
        </View>

        <BuddyRecordsList
          title="Your Records"
          records={yourRecords}
          onReact={handleReact}
        />
        <BuddyRecordsList
          title={`${buddyFirstName(person.name)}'s Records`}
          records={buddyRecords}
          onReact={handleReact}
        />
      </ScrollView>

      <BuddyActivitySheet
        visible={activityOpen}
        items={activity}
        onClose={() => setActivityOpen(false)}
        onCheer={handleCheer}
      />
      <BuddyMoreSheet
        visible={moreOpen}
        onClose={() => setMoreOpen(false)}
        onRemove={() => {
          setMoreOpen(false);
          confirmDestructive({
            title: "Remove buddy?",
            message: `You’ll no longer be buddies with ${person.name}.`,
            confirmLabel: "Remove",
            onConfirm: () => runPairingAction(removeBuddy),
          });
        }}
        onBlock={() => {
          setMoreOpen(false);
          confirmDestructive({
            title: "Block buddy?",
            message: `${person.name} won’t be able to invite you again.`,
            confirmLabel: "Block",
            onConfirm: () => runPairingAction(blockBuddy),
          });
        }}
      />
      <BuddyNudgeSentModal
        visible={nudgeSent}
        buddyName={person.name}
        nudgesUsed={shownNudgesUsed}
        nudgeLimit={nudgeLimit}
        onDismiss={() => setNudgeSent(false)}
      />
    </>
  );
}

const s = StyleSheet.create({
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 16,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 48,
  },
  errorScroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
});
