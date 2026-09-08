import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from "react-native";
import { useMemo } from "react";
import { Ionicons } from "@expo/vector-icons";
import { fonts, ColorScheme, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { DaySchedule } from "../types";
import { getTypeBadge } from "../constants/planning";
import { PlanDayStatus } from "../utils/planWeek";

const PREVIEW_COUNT = 3;
const CARD_RADIUS = 18;

type Props = {
  day: string;
  dayLabel: string;
  status: PlanDayStatus;
  isToday: boolean;
  schedule?: DaySchedule;
  doneSummary?: string | null;
  onPress: () => void;
};

export default function ScheduleDayCard({
  day,
  dayLabel,
  status,
  isToday,
  schedule,
  doneSummary,
  onPress,
}: Props) {
  const { colors, isDark } = useTheme();
  const s = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const typeBadge = schedule ? getTypeBadge(colors)[schedule.type] : null;

  const focuses = schedule?.focuses ?? [];
  const focusTitle =
    schedule?.type === "rest"
      ? "REST"
      : (focuses[0] ?? "Workout").toUpperCase();
  const moreFocuses = Math.max(0, focuses.length - 1);

  const exercises = schedule?.exercises ?? [];
  const preview = exercises.slice(0, PREVIEW_COUNT);
  const moreExercises = Math.max(0, exercises.length - PREVIEW_COUNT);

  const showToday = isToday && status !== "done";
  const isDone = status === "done";
  const isRest = status === "rest";
  const isUnplanned = status === "unplanned";

  const [weekdayPart, ...dateRestParts] = dayLabel.split(" ");
  const dateRestLabel = dateRestParts.join(" ");

  const statusBadge = isDone
    ? { label: "✓ Done", tone: "done" as const }
    : showToday
      ? { label: "TODAY", tone: "today" as const }
      : status === "training"
        ? { label: "Planned", tone: "muted" as const }
        : null;

  return (
    <TouchableOpacity
      style={[
        s.card,
        isDone && s.cardDone,
        showToday && !isUnplanned && s.cardToday,
        isUnplanned && s.cardUnplanned,
      ]}
      onPress={onPress}
      activeOpacity={0.8}
      testID={`schedule-day-card-${day}`}
    >
      {showToday && !isUnplanned ? (
        <View style={s.insetHighlight} pointerEvents="none" />
      ) : null}

      <View style={s.content}>
        <View style={s.topRow}>
          {showToday ? (
            <Text style={s.date}>
              <Text style={s.dateWeekdayToday}>{weekdayPart}</Text>
              {dateRestLabel ? (
                <Text style={s.dateRestToday}> {dateRestLabel}</Text>
              ) : null}
            </Text>
          ) : (
            <Text style={[s.date, isDone && s.dateDone]}>{dayLabel}</Text>
          )}

          <View style={s.badgeRow}>
            {statusBadge ? (
              <View
                style={[
                  s.badge,
                  statusBadge.tone === "done" && s.badgeDone,
                  statusBadge.tone === "today" && s.badgeToday,
                  statusBadge.tone === "muted" && s.badgeMuted,
                ]}
              >
                <Text
                  style={[
                    s.badgeText,
                    statusBadge.tone === "done" && s.badgeTextDone,
                    statusBadge.tone === "today" && s.badgeTextToday,
                    statusBadge.tone === "muted" && s.badgeTextMuted,
                  ]}
                >
                  {statusBadge.label}
                </Text>
              </View>
            ) : null}

            {typeBadge && !isUnplanned ? (
              <View style={s.typeBadge}>
                <Text style={s.typeBadgeText}>{typeBadge.label}</Text>
              </View>
            ) : null}

            <Ionicons
              name="chevron-forward"
              size={16}
              color={showToday ? colors.amber : colors.muted}
              style={s.chevron}
            />
          </View>
        </View>

        {isUnplanned ? (
          <Text style={s.emptyCopy}>Tap to plan this day</Text>
        ) : isRest ? (
          <>
            <Text style={s.focusTitle}>😴 REST</Text>
            <Text style={s.restSub}>Recovery · Walk · Stretch</Text>
          </>
        ) : (
          <>
            <Text style={s.focusTitle}>{focusTitle}</Text>
            {moreFocuses > 0 && !isDone ? (
              <Text style={s.moreFocuses}>+{moreFocuses} more</Text>
            ) : null}

            {isDone ? (
              doneSummary ? (
                <Text style={s.doneSummary}>{doneSummary}</Text>
              ) : null
            ) : (
              preview.length > 0 && (
                <View style={s.exTagRow}>
                  {preview.map((exercise) => (
                    <View
                      key={exercise.name}
                      style={[s.exTag, showToday && s.exTagToday]}
                    >
                      <Text
                        style={[s.exTagText, showToday && s.exTagTextToday]}
                        numberOfLines={1}
                      >
                        {exercise.name}
                      </Text>
                    </View>
                  ))}
                  {moreExercises > 0 ? (
                    <View
                      style={[
                        s.exTag,
                        s.exTagMore,
                        showToday && s.exTagMoreToday,
                      ]}
                    >
                      <Text
                        style={[
                          s.exTagMoreText,
                          showToday && s.exTagMoreTextToday,
                        ]}
                      >
                        +{moreExercises} more
                      </Text>
                    </View>
                  ) : null}
                </View>
              )
            )}
          </>
        )}
      </View>
    </TouchableOpacity>
  );
}

function createStyles(colors: ColorScheme, isDark: boolean) {
  return StyleSheet.create({
    card: {
      position: "relative",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: CARD_RADIUS,
      paddingTop: 18,
      paddingRight: 18,
      paddingBottom: 16,
      paddingLeft: 20,
      marginBottom: spacing.itemGap,
    },
    cardDone: {
      backgroundColor: isDark ? "#0A1A12" : colors.doneSurface,
      borderWidth: 0,
      borderLeftWidth: 3,
      borderLeftColor: "#10B981",
    },
    cardToday: {
      backgroundColor: isDark ? "#1A1A24" : colors.surface,
      borderWidth: 0,
      borderLeftWidth: 3,
      borderLeftColor: colors.amber,
      ...Platform.select({
        ios: {
          shadowColor: colors.amber,
          shadowOffset: { width: 0, height: 12 },
          shadowOpacity: 0.25,
          shadowRadius: 14,
        },
        android: {
          elevation: 8,
        },
        default: {},
      }),
    },
    cardUnplanned: {
      borderStyle: "dashed",
      borderColor: colors.border,
      backgroundColor: "transparent",
    },
    insetHighlight: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 1,
      backgroundColor: "rgba(255,255,255,0.04)",
    },
    content: {
      zIndex: 1,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      marginBottom: 10,
    },
    date: {
      fontFamily: fonts.mono,
      fontSize: 12,
      letterSpacing: 0.8,
      color: colors.subtext,
      flexShrink: 1,
      fontWeight: 700,
    },
    dateWeekdayToday: {
      fontFamily: fonts.monoBold,
      color: colors.amber,
      fontWeight: 700,
      fontSize: 12,
    },
    dateRestToday: {
      fontFamily: fonts.mono,
      color: colors.subtext,
    },
    dateDone: {
      color: colors.subtext,
    },
    badgeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      flexShrink: 0,
    },
    badge: {
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderWidth: 1,
    },
    badgeDone: {
      backgroundColor: colors.successDim,
      borderColor: colors.doneBorder,
    },
    badgeToday: {
      backgroundColor: colors.amber,
      borderColor: colors.amber,
    },
    badgeMuted: {
      backgroundColor: colors.elevated,
      borderColor: colors.border,
    },
    badgeText: {
      fontFamily: fonts.bodySemi,
      fontSize: 10,
      letterSpacing: 0.4,
    },
    badgeTextDone: {
      color: colors.success,
    },
    badgeTextToday: {
      color: "#0A0A0A",
    },
    badgeTextMuted: {
      color: colors.subtext,
    },
    typeBadge: {
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: "transparent",
    },
    typeBadgeText: {
      fontFamily: fonts.body,
      fontSize: 10,
      color: colors.subtext,
    },
    chevron: {
      marginLeft: 2,
    },
    focusTitle: {
      fontFamily: fonts.display,
      fontSize: 26,
      lineHeight: 28,
      letterSpacing: 1,
      color: colors.text,
      marginBottom: 6,
    },
    moreFocuses: {
      fontFamily: fonts.bodyMedium,
      fontSize: 12,
      color: colors.amber,
      marginBottom: 10,
    },
    doneSummary: {
      fontFamily: fonts.mono,
      fontSize: 12,
      color: colors.success,
      marginTop: 2,
    },
    restSub: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.subtext,
    },
    emptyCopy: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.muted,
      textAlign: "center",
      paddingVertical: 8,
    },
    exTagRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
      marginTop: 4,
    },
    exTag: {
      backgroundColor: colors.pillBackground,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 5,
      maxWidth: "100%",
    },
    exTagToday: {
      backgroundColor: "rgba(245,158,11,0.1)",
      borderColor: "rgba(245,158,11,0.25)",
      paddingHorizontal: 13,
      paddingVertical: 7,
    },
    exTagText: {
      fontFamily: fonts.body,
      fontSize: 11,
      color: colors.subtext,
    },
    exTagTextToday: {
      color: isDark ? "#F5D9A8" : "#92400E",
      fontSize: 12.5,
    },
    exTagMore: {
      backgroundColor: colors.activeBanner,
      borderColor: colors.amberDim,
    },
    exTagMoreToday: {
      backgroundColor: colors.amber,
      borderColor: colors.amber,
    },
    exTagMoreText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      color: colors.amber,
    },
    exTagMoreTextToday: {
      color: "#0A0A0A",
      fontFamily: fonts.bodySemi,
    },
  });
}
