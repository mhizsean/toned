import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from "react-native";
import { useId, useMemo } from "react";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, RadialGradient, Stop, Rect } from "react-native-svg";
import { fonts, ColorScheme, radius } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { DaySchedule } from "../types";
import { getTypeBadge } from "../constants/planning";
import { formatFocusesDisplay } from "../data/exerciseTypes";
import { stripEmoji } from "../utils/text";

const PREVIEW_COUNT = 3;
const PILL_GLOW_SIZE = 160;

type Props = {
  plan: DaySchedule;
  canStart: boolean;
  doneForToday: boolean;
  doneSummary?: string | null;
  onStartWithPlan: () => void;
  onStartBlank: () => void;
  onLogAnother?: () => void;
};

export default function TodayPlanHeroCard({
  plan,
  canStart,
  doneForToday,
  doneSummary,
  onStartWithPlan,
  onStartBlank,
  onLogAnother,
}: Props) {
  const { colors, isDark } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const glowId = useId().replace(/:/g, "");
  const badge = getTypeBadge(colors)[plan.type];
  const accent = doneForToday ? colors.success : badge.color;
  const focusTitle =
    plan.type === "rest"
      ? "REST DAY"
      : stripEmoji(
          formatFocusesDisplay(plan.focuses) || "Workout",
        ).toUpperCase();

  const preview = plan.exercises.slice(0, PREVIEW_COUNT);
  const moreCount = Math.max(0, plan.exercises.length - PREVIEW_COUNT);
  const hasExercises = plan.exercises.length > 0 && plan.type !== "rest";

  const cardColors = doneForToday
    ? isDark
      ? (["#0F1F18", "#0A1A12", "#07140E"] as const)
      : (["#E8F5EF", "#E8F5EF", "#DCF0E6"] as const)
    : isDark
      ? (["#16161f", "#111119", "#0d0d13"] as const)
      : (["#FFFBF5", "#FFFFFF", "#F7F5F2"] as const);

  const washColor = doneForToday
    ? "rgba(16,185,129,0.14)"
    : isDark
      ? "rgba(245,158,11,0.14)"
      : "rgba(217,119,6,0.10)";

  const glowHex = doneForToday ? "#10B981" : isDark ? "#F59E0B" : "#D97706";
  const glowOpacity = doneForToday ? 0.12 : 0.1;

  return (
    <View
      style={[s.card, doneForToday ? s.cardDone : s.cardActive]}
      testID="today-plan-hero"
    >
      <LinearGradient
        colors={cardColors}
        locations={[0, 0.55, 1]}
        start={{ x: 0.65, y: 0 }}
        end={{ x: 0.35, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[washColor, "transparent"]}
        locations={[0, 0.55]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.85, y: 0.75 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={s.pillGlowHost} pointerEvents="none">
        <Svg width={PILL_GLOW_SIZE} height={PILL_GLOW_SIZE}>
          <Defs>
            <RadialGradient
              id={glowId}
              cx="80"
              cy="80"
              rx="80"
              ry="80"
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0%" stopColor={glowHex} stopOpacity={glowOpacity} />
              <Stop offset="70%" stopColor={glowHex} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect
            x={0}
            y={0}
            width={PILL_GLOW_SIZE}
            height={PILL_GLOW_SIZE}
            fill={`url(#${glowId})`}
          />
        </Svg>
      </View>
      <View style={s.insetHighlight} pointerEvents="none" />

      <View style={s.content}>
        <View style={s.topRow}>
          <Text style={s.label}>TODAY'S PLAN</Text>
          <View style={[s.badge, doneForToday ? s.badgeDone : s.badgeActive]}>
            <Text style={[s.badgeText, { color: accent }]}>{badge.label}</Text>
          </View>
        </View>

        <Text style={s.focus}>{focusTitle}</Text>

        {plan.type === "rest" ? (
          <Text style={s.restCopy}>
            Take it easy — recovery is part of the plan.
          </Text>
        ) : (
          <>
            {preview.map((exercise, index) => (
              <View
                key={`${exercise.name}-${index}`}
                style={[
                  s.exerciseRow,
                  index < preview.length - 1 && s.exerciseDivider,
                  doneForToday &&
                    index < preview.length - 1 &&
                    s.exerciseDividerDone,
                ]}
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
            <Text style={s.trophy} accessibilityLabel="Trophy">
              🏆
            </Text>
            <Text style={s.doneTitle}>DONE FOR TODAY!</Text>
            <Text style={s.doneSummary}>{doneSummary ?? "Great work"}</Text>
            {canStart && onLogAnother ? (
              <TouchableOpacity
                style={s.logAnotherBtn}
                onPress={onLogAnother}
                activeOpacity={0.8}
                testID="log-another-workout"
              >
                <Text style={s.logAnotherBtnText}>LOG ANOTHER WORKOUT</Text>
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
              <Text style={s.setupHint}>
                Add exercises to your library to start
              </Text>
            )}
          </>
        )}
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    card: {
      position: "relative",
      borderRadius: radius.hero,
      paddingTop: 22,
      paddingHorizontal: 20,
      paddingBottom: 20,
      marginBottom: 16,
      overflow: "hidden",
      borderWidth: 1,
      ...Platform.select({
        ios: {
          shadowColor: "#000000",
          shadowOffset: { width: 0, height: 20 },
          shadowOpacity: 0.6,
          shadowRadius: 20,
        },
        android: {
          elevation: 8,
        },
        default: {},
      }),
    },
    cardActive: {
      borderColor: "rgba(245,158,11,0.18)",
    },
    cardDone: {
      borderColor: colors.doneBorder,
    },
    pillGlowHost: {
      position: "absolute",
      top: -40,
      right: -40,
      width: PILL_GLOW_SIZE,
      height: PILL_GLOW_SIZE,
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
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderWidth: 1,
      backgroundColor: "rgba(0,0,0,0.25)",
    },
    badgeActive: {
      borderColor: "rgba(245,158,11,0.35)",
      backgroundColor: colors.activeBanner,
    },
    badgeDone: {
      borderColor: colors.doneBorder,
      backgroundColor: colors.successDim,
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
    exerciseDividerDone: {
      borderBottomColor: colors.doneBorder,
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
      fontSize: 15,
      color: colors.text,
      fontWeight: 600,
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
      marginTop: 22,
      alignItems: "center",
    },
    trophy: {
      fontSize: 28,
      marginBottom: 8,
    },
    doneTitle: {
      fontFamily: fonts.display,
      fontSize: 26,
      letterSpacing: 1.5,
      color: colors.success,
      marginBottom: 6,
      fontWeight: 800,
    },
    doneSummary: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.subtext,
      textAlign: "center",
      marginBottom: 18,
    },
    logAnotherBtn: {
      alignSelf: "stretch",
      borderWidth: 1.5,
      borderColor: colors.amber,
      borderRadius: 999,
      paddingVertical: 14,
      paddingHorizontal: 16,
      alignItems: "center",
      backgroundColor: "transparent",
    },
    logAnotherBtnText: {
      fontFamily: fonts.bodySemi,
      fontSize: 12,
      letterSpacing: 1.2,
      color: colors.amber,
    },
  });
}
