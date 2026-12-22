import { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ColorScheme, fonts } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import type { BuddyPerson, BuddyTrainingStatus } from "../../types/buddy";
import {
  buddyPlanMeta,
  buddyStatusEmoji,
  buddyStatusLabel,
  formatStreakBadge,
  nextNudgeLabel,
} from "../../utils/buddy";
import { profileDisplayHandle } from "../../utils/username";
import AuthPrimaryButton from "../auth/AuthPrimaryButton";
import ProfileAvatar from "../ProfileAvatar";

type Props = {
  person: BuddyPerson;
  trainingStatus: BuddyTrainingStatus;
  sessionLabel: string;
  updatedAgo: string;
  streakDays: number;
  nudgesUsed: number;
  nudgeLimit?: number;
  nudgeDisabled: boolean;
  onNudge: () => void;
  onMore: () => void;
  onViewActivity: () => void;
  onViewLeaderboard: () => void;
  incomingNudgeLabel?: string | null;
  activityHasUnseen?: boolean;
};

export default function BuddyStatusCard({
  person,
  trainingStatus,
  sessionLabel,
  updatedAgo,
  streakDays,
  nudgesUsed,
  nudgeLimit,
  nudgeDisabled,
  onNudge,
  onMore,
  onViewActivity,
  onViewLeaderboard,
  incomingNudgeLabel = null,
  activityHasUnseen = false,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const handle = profileDisplayHandle(person);
  const meta = buddyPlanMeta(trainingStatus, sessionLabel, updatedAgo);
  const statusColor =
    trainingStatus === "completed"
      ? colors.success
      : trainingStatus === "in_progress"
        ? colors.amber
        : colors.subtext;

  return (
    <View style={s.card} testID="buddy-status-card">
      <View style={s.header}>
        <ProfileAvatar
          name={person.name}
          email={person.email || person.username}
          avatarId={person.avatarId}
          size={48}
          testID="buddy-status-avatar"
        />
        <View style={s.identity}>
          <Text style={s.name}>{person.name}</Text>
          {handle ? <Text style={s.handle}>{handle}</Text> : null}
        </View>
        <View style={s.streak} testID="buddy-streak">
          <Text style={s.streakLabel}>{`🔥 ${formatStreakBadge(streakDays)}`}</Text>
        </View>
      </View>

      <View style={s.statusRow}>
        <Text style={[s.status, { color: statusColor }]} testID="buddy-training-status">
          {`${buddyStatusEmoji(trainingStatus)} ${buddyStatusLabel(trainingStatus)}`}
        </Text>
        {meta ? <Text style={s.meta}>{meta}</Text> : null}
      </View>

      {incomingNudgeLabel ? (
        <View style={s.nudgeBanner} testID="buddy-incoming-nudge">
          <Text style={s.nudgeBannerText}>{incomingNudgeLabel}</Text>
        </View>
      ) : null}

      <View style={s.divider} />

      <View style={s.actions}>
        <View style={s.nudgeWrap}>
          <AuthPrimaryButton
            label={`💪 ${nextNudgeLabel(nudgesUsed, nudgeLimit)}`}
            onPress={onNudge}
            disabled={nudgeDisabled}
            testID="buddy-nudge"
          />
        </View>
        <TouchableOpacity
          style={s.more}
          onPress={onMore}
          accessibilityLabel="Buddy options"
          testID="buddy-more"
        >
          <Ionicons name="ellipsis-horizontal" size={18} color={colors.text} />
        </TouchableOpacity>
      </View>

      <View style={s.links}>
        <TouchableOpacity
          onPress={onViewActivity}
          testID="buddy-view-activity"
          accessibilityRole="button"
        >
          <View style={s.activityLink}>
            <Text style={s.link}>View Activity →</Text>
            {activityHasUnseen ? (
              <View style={s.unseenDot} testID="buddy-activity-unseen" />
            ) : null}
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onViewLeaderboard}
          testID="buddy-view-leaderboard"
          accessibilityRole="button"
        >
          <Text style={s.link}>View Leaderboard →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      borderTopWidth: 3,
      borderTopColor: colors.amber,
      padding: 18,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    identity: {
      flex: 1,
      minWidth: 0,
    },
    name: {
      fontFamily: fonts.bodySemi,
      fontSize: 18,
      color: colors.text,
    },
    handle: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.subtext,
      marginTop: 2,
    },
    streak: {
      backgroundColor: colors.amberDim,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    streakLabel: {
      fontFamily: fonts.bodySemi,
      fontSize: 12,
      color: colors.amber,
    },
    statusRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      marginTop: 16,
    },
    status: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
    },
    meta: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.subtext,
      flexShrink: 1,
      textAlign: "right",
    },
    nudgeBanner: {
      marginTop: 12,
      backgroundColor: colors.amberDim,
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    nudgeBannerText: {
      fontFamily: fonts.bodySemi,
      fontSize: 13,
      color: colors.amber,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
      marginVertical: 16,
    },
    actions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    nudgeWrap: {
      flex: 1,
    },
    more: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.elevated,
      alignItems: "center",
      justifyContent: "center",
    },
    links: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 16,
    },
    activityLink: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    unseenDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.amber,
    },
    link: {
      fontFamily: fonts.bodySemi,
      fontSize: 13,
      color: colors.amber,
    },
  });
}
