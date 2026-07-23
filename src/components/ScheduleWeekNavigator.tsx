import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useMemo } from "react";
import { Ionicons } from "@expo/vector-icons";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { PlanWeekDay, PlanWeekLegend } from "../utils/planWeek";

type Props = {
  label: string;
  days: PlanWeekDay[];
  legend: PlanWeekLegend;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onPressDay?: (day: PlanWeekDay) => void;
};

export default function ScheduleWeekNavigator({
  label,
  days,
  legend,
  onPrevWeek,
  onNextWeek,
  onPressDay,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.wrap} testID="schedule-week-navigator">
      <View style={s.card}>
        <View style={s.header}>
          <TouchableOpacity
            onPress={onPrevWeek}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel="Previous week"
            testID="schedule-week-prev"
          >
            <Ionicons name="chevron-back" size={16} color={colors.subtext} />
          </TouchableOpacity>
          <Text style={s.label} testID="schedule-week-label">
            {label}
          </Text>
          <TouchableOpacity
            onPress={onNextWeek}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel="Next week"
            testID="schedule-week-next"
          >
            <Ionicons name="chevron-forward" size={16} color={colors.subtext} />
          </TouchableOpacity>
        </View>

        <View style={s.dayRow}>
          {days.map((day) => {
            const marker = markerStyle(day.status, colors);
            const isFramed = day.status === "done" || day.isToday;

            return (
              <TouchableOpacity
                key={day.dayKey}
                style={s.dayCol}
                onPress={onPressDay ? () => onPressDay(day) : undefined}
                disabled={!onPressDay}
                activeOpacity={0.75}
                testID={`schedule-week-day-${day.day}`}
              >
                <View
                  style={[
                    s.dayCell,
                    day.status === "done" && s.dayCellDone,
                    day.isToday && day.status !== "done" && s.dayCellToday,
                    !isFramed && s.dayCellPlain,
                  ]}
                >
                  <Text
                    style={[
                      s.letter,
                      day.status === "done" && s.letterDone,
                      day.isToday && day.status !== "done" && s.letterToday,
                    ]}
                  >
                    {day.label}
                  </Text>
                  <View
                    style={[
                      s.marker,
                      marker.filled && { backgroundColor: marker.color },
                      !marker.filled && {
                        borderColor: marker.color,
                        borderWidth: 1.5,
                        backgroundColor: "transparent",
                      },
                    ]}
                  />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={s.legend}>
        <View style={s.legendItem}>
          <View style={[s.legendDot, { backgroundColor: colors.amber }]} />
          <Text style={s.legendText}>
            {legend.training} training day{legend.training === 1 ? "" : "s"}
          </Text>
        </View>
        <Text style={s.legendSep}>·</Text>
        <View style={s.legendItem}>
          <View style={[s.legendDot, { backgroundColor: colors.muted }]} />
          <Text style={s.legendText}>
            {legend.rest} rest{legend.rest === 1 ? "" : "s"}
          </Text>
        </View>
        <Text style={s.legendSep}>·</Text>
        <View style={s.legendItem}>
          <View style={[s.legendRing, { borderColor: colors.amber }]} />
          <Text style={s.legendText}>{legend.unplanned} unplanned</Text>
        </View>
      </View>
    </View>
  );
}

function markerStyle(
  status: PlanWeekDay["status"],
  colors: ColorScheme,
): { color: string; filled: boolean } {
  switch (status) {
    case "done":
      return { color: colors.success, filled: true };
    case "training":
      return { color: colors.amber, filled: true };
    case "rest":
      return { color: colors.muted, filled: true };
    case "unplanned":
    default:
      return { color: colors.amber, filled: false };
  }
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    wrap: {
      marginBottom: spacing.sectionGap,
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.xl,
      paddingHorizontal: spacing.cardPadding,
      paddingTop: 14,
      paddingBottom: 16,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 18,
    },
    label: {
      fontFamily: fonts.bodySemi,
      fontSize: 12,
      letterSpacing: 1.4,
      color: colors.text,
    },
    dayRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 4,
    },
    dayCol: {
      flex: 1,
      alignItems: "center",
    },
    dayCell: {
      width: "100%",
      maxWidth: 44,
      minHeight: 48,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 8,
      borderWidth: 1.5,
      borderColor: "transparent",
    },
    dayCellPlain: {
      borderWidth: 0,
      backgroundColor: "transparent",
    },
    dayCellDone: {
      backgroundColor: colors.successDim,
      borderColor: "transparent",
    },
    dayCellToday: {
      backgroundColor: "transparent",
      borderColor: colors.amber,
    },
    letter: {
      fontFamily: fonts.bodySemi,
      fontSize: 13,
      color: colors.muted,
    },
    letterDone: {
      color: colors.success,
    },
    letterToday: {
      color: colors.amber,
    },
    marker: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    legend: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      marginTop: 12,
      paddingHorizontal: 4,
    },
    legendItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    legendSep: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.muted,
      marginHorizontal: 2,
    },
    legendDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    legendRing: {
      width: 6,
      height: 6,
      borderRadius: 3,
      borderWidth: 1.5,
      backgroundColor: "transparent",
    },
    legendText: {
      fontFamily: fonts.body,
      fontSize: 11,
      color: colors.subtext,
    },
  });
}
