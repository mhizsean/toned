import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useMemo } from "react";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";

export type GetStartedStepId = "library" | "schedule" | "session";

type Step = {
  id: GetStartedStepId;
  title: string;
  subtitle: string;
  done: boolean;
  active: boolean;
};

type Props = {
  hasLibrary: boolean;
  hasSchedule: boolean;
  hasSessions: boolean;
  onPressStep: (id: GetStartedStepId) => void;
};

const QUOTE = "The only bad workout is the one that didn't happen.";

export default function GetStartedTimeline({
  hasLibrary,
  hasSchedule,
  hasSessions,
  onPressStep,
}: Props) {
  const { colors, isDark } = useTheme();
  const s = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  const steps: Step[] = useMemo(() => {
    const libraryDone = hasLibrary;
    const scheduleDone = hasSchedule;
    const sessionDone = hasSessions;

    let activeId: GetStartedStepId = "library";
    if (libraryDone && !scheduleDone) activeId = "schedule";
    else if (libraryDone && scheduleDone) activeId = "session";

    return [
      {
        id: "library",
        title: "Add exercises to your library",
        subtitle: "Choose the exercises you do at the gym",
        done: libraryDone,
        active: activeId === "library" && !libraryDone,
      },
      {
        id: "schedule",
        title: "Set up your weekly schedule",
        subtitle: "Plan what you'll train each day",
        done: scheduleDone,
        active: activeId === "schedule" && !scheduleDone,
      },
      {
        id: "session",
        title: "Log your first session",
        subtitle: "Track your sets, reps and weights",
        done: sessionDone,
        active: activeId === "session" && !sessionDone,
      },
    ];
  }, [hasLibrary, hasSchedule, hasSessions]);

  const accentThroughIndex = steps.reduce((last, step, index) => {
    if (step.done || step.active) return index;
    return last;
  }, -1);

  const railProgress =
    accentThroughIndex < 0
      ? 0
      : (accentThroughIndex + (steps[accentThroughIndex]?.active ? 0.5 : 0)) /
        Math.max(steps.length - 1, 1);

  return (
    <View style={s.wrap} testID="get-started-timeline">
      <Text style={s.heading}>GET STARTED</Text>

      <View style={s.list}>
        <View style={s.railTrack} pointerEvents="none">
          <View style={s.railBase} />
          {railProgress > 0 ? (
            <View
              style={[
                s.railAccent,
                { height: `${Math.min(railProgress, 1) * 100}%` },
              ]}
            />
          ) : null}
        </View>

        {steps.map((step, index) => {
          const accent = step.done || step.active;

          return (
            <TouchableOpacity
              key={step.id}
              style={[s.row, step.active && s.rowActive]}
              onPress={() => onPressStep(step.id)}
              activeOpacity={0.75}
              testID={`get-started-step-${step.id}`}
            >
              <View
                style={[
                  s.circle,
                  accent && s.circleAccent,
                  step.done && s.circleDone,
                  step.active && s.circleActive,
                ]}
              >
                <Text
                  style={[
                    s.circleText,
                    step.active && s.circleTextActive,
                    step.done && s.circleTextDone,
                  ]}
                >
                  {step.done ? "✓" : String(index + 1)}
                </Text>
              </View>

              <View style={s.copy}>
                <Text style={s.title}>{step.title}</Text>
                <Text style={s.subtitle}>{step.subtitle}</Text>
              </View>

              <Text style={[s.arrow, accent && s.arrowAccent]}>→</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={s.quoteCard}>
        <Text style={s.quote}>“{QUOTE}”</Text>
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme, isDark: boolean) {
  const circleSize = 30;
  const railLeft = 22; // row pad 8 + half circle

  return StyleSheet.create({
    wrap: {
      marginBottom: spacing.sectionGap,
    },
    heading: {
      fontFamily: fonts.body,
      fontSize: 10,
      letterSpacing: 2,
      color: colors.subtext,
      marginBottom: 8,
    },
    list: {
      position: "relative",
      marginBottom: spacing.itemGap,
    },
    railTrack: {
      position: "absolute",
      left: railLeft,
      top: 28,
      bottom: 28,
      width: 2,
      alignItems: "center",
    },
    railBase: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: colors.border,
      borderRadius: 1,
    },
    railAccent: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      backgroundColor: colors.amber,
      borderRadius: 1,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 14,
      paddingHorizontal: 8,
      borderRadius: radius.md,
      gap: 12,
    },
    rowActive: {
      backgroundColor: colors.activeBanner,
    },
    circle: {
      width: circleSize,
      height: circleSize,
      borderRadius: circleSize / 2,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.background,
      alignItems: "center",
      justifyContent: "center",
      zIndex: 1,
    },
    circleAccent: {
      borderColor: colors.amber,
    },
    circleActive: {
      backgroundColor: colors.amber,
      borderColor: colors.amber,
    },
    circleDone: {
      backgroundColor: colors.amber,
      borderColor: colors.amber,
    },
    circleText: {
      fontFamily: fonts.bodySemi,
      fontSize: 13,
      color: colors.muted,
    },
    circleTextActive: {
      color: "#0A0A0A",
    },
    circleTextDone: {
      color: "#0A0A0A",
      fontSize: 14,
    },
    copy: {
      flex: 1,
      paddingRight: 4,
    },
    title: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.text,
      marginBottom: 3,
    },
    subtitle: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.subtext,
      lineHeight: 17,
    },
    arrow: {
      fontFamily: fonts.body,
      fontSize: 18,
      color: colors.muted,
    },
    arrowAccent: {
      color: colors.amber,
    },
    quoteCard: {
      borderRadius: 16,
      paddingVertical: 16,
      paddingHorizontal: 18,
      backgroundColor: isDark
        ? "rgba(255,255,255,0.02)"
        : "rgba(0,0,0,0.02)",
      borderWidth: 1,
      borderColor: isDark
        ? "rgba(255,255,255,0.05)"
        : "rgba(0,0,0,0.05)",
    },
    quote: {
      fontFamily: fonts.body,
      fontSize: 13,
      fontStyle: "italic",
      color: colors.subtext,
      textAlign: "center",
      lineHeight: 20,
    },
  });
}
