import { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ColorScheme, fonts, radius } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import type { BuddyPerson, BuddyStatus } from "../../types/buddy";
import {
  buddyCardCopy,
  buddyExperienceLabel,
  buddyFrequencyLabel,
  buddyPrimaryGoalLabel,
} from "../../utils/buddy";
import { profileDisplayHandle } from "../../utils/username";
import AuthPrimaryButton from "../auth/AuthPrimaryButton";
import ProfileAvatar from "../ProfileAvatar";

type Props = {
  person: BuddyPerson;
  status: Exclude<BuddyStatus, "none" | "active">;
  onCancel?: () => void;
  onAccept?: () => void;
  onDecline?: () => void;
};

const BADGE: Record<Exclude<BuddyStatus, "none" | "active">, string> = {
  outgoing: "PENDING",
  incoming: "INVITE",
};

export default function BuddyRequestCard({
  person,
  status,
  onCancel,
  onAccept,
  onDecline,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const handle = profileDisplayHandle(person);
  const { waiting, headline } = buddyCardCopy(status, person);
  const stats = [
    { label: "Primary goal", value: buddyPrimaryGoalLabel(person) },
    { label: "Experience", value: buddyExperienceLabel(person) },
    { label: "Frequency", value: buddyFrequencyLabel(person) },
  ];

  return (
    <View style={s.card} testID={`buddy-card-${status}`}>
      <View style={s.badge}>
        <Text style={s.badgeLabel}>{BADGE[status]}</Text>
      </View>

      <ProfileAvatar
        name={person.name}
        email={person.email || person.username}
        avatarId={person.avatarId}
        size={72}
        testID="buddy-card-avatar"
      />
      <Text style={s.name}>{person.name}</Text>
      {handle ? <Text style={s.handle}>{handle}</Text> : null}

      <View style={s.divider} />
      <Text style={s.waiting}>{waiting}</Text>
      {headline ? <Text style={s.headline}>{headline}</Text> : null}

      <View style={s.stats}>
        {stats.map((row) => (
          <View key={row.label} style={s.statRow}>
            <Text style={s.statLabel}>{row.label}</Text>
            <Text style={s.statValue}>{row.value}</Text>
          </View>
        ))}
      </View>

      {status === "outgoing" && onCancel ? (
        <TouchableOpacity
          style={s.outlineBtn}
          onPress={onCancel}
          activeOpacity={0.8}
          testID="buddy-cancel-invite"
          accessibilityRole="button"
        >
          <Text style={s.outlineLabel}>Cancel invite</Text>
        </TouchableOpacity>
      ) : null}

      {status === "incoming" ? (
        <View style={s.incomingActions}>
          {onAccept ? (
            <AuthPrimaryButton
              label="Accept invite"
              onPress={onAccept}
              testID="buddy-accept-invite"
            />
          ) : null}
          {onDecline ? (
            <TouchableOpacity
              style={s.outlineBtn}
              onPress={onDecline}
              activeOpacity={0.8}
              testID="buddy-decline-invite"
              accessibilityRole="button"
            >
              <Text style={s.outlineLabel}>Decline</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: 28,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 22,
      paddingTop: 22,
      paddingBottom: 20,
      alignItems: "center",
    },
    badge: {
      position: "absolute",
      top: 16,
      right: 16,
      backgroundColor: colors.elevated,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    badgeLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 10,
      letterSpacing: 1.2,
      color: colors.subtext,
    },
    name: {
      fontFamily: fonts.bodySemi,
      fontSize: 22,
      color: colors.text,
      marginTop: 14,
    },
    handle: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.subtext,
      marginTop: 4,
    },
    divider: {
      alignSelf: "stretch",
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
      marginVertical: 18,
    },
    waiting: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.subtext,
      textAlign: "center",
      marginBottom: 14,
    },
    headline: {
      fontFamily: fonts.bodySemi,
      fontSize: 16,
      color: colors.amber,
      textAlign: "center",
      marginBottom: 14,
    },
    stats: {
      alignSelf: "stretch",
      backgroundColor: colors.background,
      borderRadius: radius.xl,
      paddingHorizontal: 16,
      paddingVertical: 8,
      marginBottom: 18,
    },
    statRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
      paddingVertical: 10,
    },
    statLabel: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.subtext,
    },
    statValue: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.text,
      textAlign: "right",
      flexShrink: 1,
    },
    incomingActions: {
      alignSelf: "stretch",
      gap: 12,
    },
    outlineBtn: {
      alignSelf: "stretch",
      minHeight: 52,
      borderRadius: 999,
      borderWidth: 1.5,
      borderColor: colors.destructive,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 16,
    },
    outlineLabel: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: colors.destructive,
    },
  });
}
