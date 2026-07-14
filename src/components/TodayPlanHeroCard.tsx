import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from "react-native";
import { useMemo } from "react";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { DaySchedule } from "../types";
import { getTypeBadge } from "../constants/planning";
import { formatFocusesDisplay } from "../data/exerciseTypes";
import { stripEmoji } from "../utils/text";

const PREVIEW_COUNT = 3;

type Props = {
  plan: DaySchedule;
  canStart: boolean;
  doneForToday: boolean;
  onStartWithPlan: () => void;
  onStartBlank: () => void;
  onLogAnother?: () => void;
};

export default function TodayPlanHeroCard({
  plan,
  canStart,
  doneForToday,
  onStartWithPlan,
  onStartBlank,
  onLogAnother,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const badge = getTypeBadge(colors)[plan.type];
  const focusTitle =
    plan.type === "rest"
      ? "REST DAY"
      : stripEmoji(formatFocusesDisplay(plan.focuses) || "Workout").toUpperCase();

  const preview = plan.exercises.slice(0, PREVIEW_COUNT);
  const moreCount = Math.max(0, plan.exercises.length - PREVIEW_COUNT);
  const hasExercises = plan.exercises.length > 0 && plan.type !== "rest";

  return (
    <View style={s.card} testID="today-plan-hero">
      <View style={s.topRow}>
        <Text style={s.label}>TODAY'S PLAN</Text>
        <View style={s.badge}>
          <Text style={[s.badgeText, { color: badge.color }]}>{badge.label}</Text>
        </View>
      </View>

      <Text style={s.focus}>{focusTitle}</Text>

      {plan.type === "rest" ? (
        <Text style={s.restCopy}>Take it easy — recovery is part of the plan.</Text>
      ) : (
        <>
          {preview.map((exercise, index) => (
            <View
              key={`${exercise.name}-${index}`}
              style={[s.exerciseRow, index < preview.length - 1 && s.exerciseDivider]}
            >
              <Text style={s.exerciseIndex}>
                {String(index + 1).padStart(2, "0")}
              </Text>
              <Text style={s.exerciseName} numberOfLines={1}>
                {exercise.name}
              </Text>
            </View>
          ))}

          {moreCount > 0 ? (
            <Text style={s.more}>+{moreCount} more</Text>
          ) : null}

          {!hasExercises ? (
            <Text style={s.restCopy}>No exercises on this day yet.</Text>
          ) : null}
        </>
      )}

      {doneForToday ? (
        <View style={s.doneBlock}>
          <Text style={s.doneTitle}>DONE FOR TODAY ✓</Text>
          {canStart && onLogAnother ? (
            <TouchableOpacity
              style={s.secondaryBtn}
              onPress={onLogAnother}
              activeOpacity={0.8}
            >
              <Text style={s.secondaryBtnText}>LOG ANOTHER WORKOUT</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : plan.type === "rest" ? (
        canStart ? (
          <TouchableOpacity onPress={onStartBlank} activeOpacity={0.75}>
            <Text style={s.blankLink}>Start blank session</Text>
          </TouchableOpacity>
        ) : null
      ) : (
        <>
          <TouchableOpacity
            style={[s.cta, !canStart && s.ctaDisabled]}
            onPress={canStart && hasExercises ? onStartWithPlan : undefined}
            disabled={!canStart || !hasExercises}
            activeOpacity={0.85}
            testID="start-with-today-plan"
          >
            <Text style={[s.ctaText, !canStart && s.ctaTextDisabled]}>
              START WITH TODAY'S PLAN
            </Text>
          </TouchableOpacity>

          {canStart ? (
            <TouchableOpacity onPress={onStartBlank} activeOpacity={0.75}>
              <Text style={s.blankLink}>Start blank session</Text>
            </TouchableOpacity>
          ) : (
            <Text style={s.setupHint}>Add exercises to your library to start</Text>
          )}
        </>
      )}
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.xl,
      padding: spacing.cardPadding,
      marginBottom: spacing.sectionGap,
      ...Platform.select({
        ios: {
          shadowColor: colors.amber,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.12,
          shadowRadius: 18,
        },
        android: {
          elevation: 3,
        },
        default: {},
      }),
    },
    topRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
    },
    label: {
      fontFamily: fonts.body,
      fontSize: 10,
      letterSpacing: 2,
      color: colors.subtext,
    },
    badge: {
      backgroundColor: colors.activeBanner,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    badgeText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
    },
    focus: {
      fontFamily: fonts.display,
      fontSize: 36,
      lineHeight: 38,
      letterSpacing: 1,
      color: colors.text,
      marginBottom: 16,
    },
    exerciseRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 10,
    },
    exerciseDivider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    exerciseIndex: {
      fontFamily: fonts.monoMedium,
      fontSize: 12,
      color: colors.amber,
      width: 24,
    },
    exerciseName: {
      flex: 1,
      fontFamily: fonts.bodyMedium,
      fontSize: 14,
      color: colors.text,
    },
    more: {
      fontFamily: fonts.bodyMedium,
      fontSize: 13,
      color: colors.amber,
      marginTop: 8,
      marginBottom: 4,
    },
    restCopy: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.subtext,
      lineHeight: 20,
      marginBottom: 8,
    },
    cta: {
      marginTop: 18,
      backgroundColor: colors.amber,
      borderRadius: radius.lg,
      paddingVertical: 16,
      alignItems: "center",
      ...Platform.select({
        ios: {
          shadowColor: colors.amber,
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.35,
          shadowRadius: 12,
        },
        android: {
          elevation: 4,
        },
        default: {},
      }),
    },
    ctaDisabled: {
      backgroundColor: colors.elevated,
      shadowOpacity: 0,
      elevation: 0,
    },
    ctaText: {
      fontFamily: fonts.bodySemi,
      fontSize: 13,
      letterSpacing: 1.2,
      color: "#0A0A0A",
    },
    ctaTextDisabled: {
      color: colors.muted,
    },
    blankLink: {
      marginTop: 14,
      textAlign: "center",
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.subtext,
    },
    setupHint: {
      marginTop: 14,
      textAlign: "center",
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.muted,
    },
    doneBlock: {
      marginTop: 18,
      alignItems: "center",
      gap: 12,
    },
    doneTitle: {
      fontFamily: fonts.display,
      fontSize: 22,
      letterSpacing: 1,
      color: colors.amber,
    },
    secondaryBtn: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingVertical: 12,
      paddingHorizontal: 16,
      alignSelf: "stretch",
      alignItems: "center",
    },
    secondaryBtnText: {
      fontFamily: fonts.bodySemi,
      fontSize: 12,
      letterSpacing: 1,
      color: colors.subtext,
    },
  });
}
