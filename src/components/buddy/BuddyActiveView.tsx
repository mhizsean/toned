import { useMemo, useRef, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { getErrorMessage } from "../../api/errors";
import { getBuddySnapshot } from "../../data/buddySnapshots";
import { useBuddyStore } from "../../store/buddyStore";
import { useWorkoutStore } from "../../store/workoutStore";
import type { BuddyPerson, BuddyReaction, BuddyRecord } from "../../types/buddy";
import { confirmDestructive } from "../../utils/alerts";
import {
  buddyFirstName,
  formatTimeAgo,
  nudgesLeft,
  rankWeekSessions,
  recordsFromSessions,
} from "../../utils/buddy";
import { buildWeekProgress } from "../../utils/homeWeek";
import BuddyActivitySheet from "./BuddyActivitySheet";
import BuddyMoreSheet from "./BuddyMoreSheet";
import BuddyNudgeSentModal from "./BuddyNudgeSentModal";
import BuddyRecordsList from "./BuddyRecordsList";
import BuddyStatusCard from "./BuddyStatusCard";
import BuddyWeekSessionsCard from "./BuddyWeekSessionsCard";

type Props = {
  person: BuddyPerson;
  tabBarInset: number;
};

function mergeReactions(
  record: BuddyRecord,
  extra: BuddyReaction[] | undefined,
): BuddyRecord {
  if (!extra?.length) return record;
  const reactions = [...record.reactions];
  extra.forEach((reaction) => {
    if (!reactions.includes(reaction)) reactions.push(reaction);
  });
  return { ...record, reactions };
}

export default function BuddyActiveView({ person, tabBarInset }: Props) {
  const snapshot = useMemo(() => getBuddySnapshot(person.id), [person.id]);
  const sessions = useWorkoutStore((state) => state.sessions);
  const nudgesUsed = useBuddyStore((state) => state.nudgesUsed);
  const lastNudgeAt = useBuddyStore((state) => state.lastNudgeAt);
  const localActivity = useBuddyStore((state) => state.localActivity);
  const reactionsByRecordId = useBuddyStore(
    (state) => state.reactionsByRecordId,
  );
  const cheeredActivityIds = useBuddyStore((state) => state.cheeredActivityIds);
  const sendNudge = useBuddyStore((state) => state.sendNudge);
  const reactToRecord = useBuddyStore((state) => state.reactToRecord);
  const cheerActivity = useBuddyStore((state) => state.cheerActivity);
  const removeBuddy = useBuddyStore((state) => state.removeBuddy);
  const blockBuddy = useBuddyStore((state) => state.blockBuddy);

  const [activityOpen, setActivityOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [nudgeSent, setNudgeSent] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const weekOffset = useRef(0);

  const yourCount = buildWeekProgress(sessions).completedCount;
  const weekRows = rankWeekSessions(
    yourCount,
    snapshot.weekSessions,
    buddyFirstName(person.name),
  );
  const yourRecords = recordsFromSessions(sessions).map((record) =>
    mergeReactions(record, reactionsByRecordId[record.id]),
  );
  const buddyRecords = snapshot.records.map((record) =>
    mergeReactions(record, reactionsByRecordId[record.id]),
  );
  const activity = [...localActivity, ...snapshot.activity];
  const updatedLabel = lastNudgeAt
    ? `Last updated ${formatTimeAgo(lastNudgeAt)}`
    : "Last updated 5 min ago";

  const handleNudge = () => {
    if (sendNudge()) setNudgeSent(true);
  };

  const runPairingAction = (action: () => Promise<void>) => {
    void action().catch((error: unknown) => {
      Alert.alert(
        "Couldn't update buddy",
        getErrorMessage(error, "Please try again."),
      );
    });
  };

  return (
    <>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[s.scroll, { paddingBottom: tabBarInset }]}
        testID="buddy-active"
      >
        <BuddyStatusCard
          person={person}
          trainingStatus={snapshot.trainingStatus}
          sessionLabel={snapshot.sessionLabel}
          updatedAgo={snapshot.updatedAgo}
          streakDays={snapshot.streakDays}
          nudgesUsed={nudgesUsed}
          nudgeDisabled={nudgesLeft(nudgesUsed) <= 0}
          onNudge={handleNudge}
          onMore={() => setMoreOpen(true)}
          onViewActivity={() => setActivityOpen(true)}
          onViewLeaderboard={() =>
            scrollRef.current?.scrollTo({
              y: weekOffset.current,
              animated: true,
            })
          }
        />

        <View
          onLayout={(event) => {
            weekOffset.current = event.nativeEvent.layout.y;
          }}
        >
          <BuddyWeekSessionsCard rows={weekRows} updatedLabel={updatedLabel} />
        </View>

        <BuddyRecordsList
          title="Your Records"
          records={yourRecords}
          onReact={reactToRecord}
        />
        <BuddyRecordsList
          title={`${buddyFirstName(person.name)}'s Records`}
          records={buddyRecords}
          onReact={reactToRecord}
        />
      </ScrollView>

      <BuddyActivitySheet
        visible={activityOpen}
        items={activity}
        cheeredIds={cheeredActivityIds}
        onClose={() => setActivityOpen(false)}
        onCheer={cheerActivity}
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
        nudgesUsed={nudgesUsed}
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
});
