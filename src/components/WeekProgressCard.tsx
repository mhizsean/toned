import { View, Text, StyleSheet } from "react-native";
import { useMemo } from "react";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { WeekDayCell } from "../utils/homeWeek";

type Props = {
  days: WeekDayCell[];
  completedCount: number;
  doneForToday?: boolean;
};

export default function WeekProgressCard({
  days,
  completedCount,
  doneForToday = false,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.card} testID="week-progress-card">
      <View style={s.header}>
        <Text style={s.title}>THIS WEEK</Text>
        <Text style={s.count}>{completedCount} / 7 days</Text>
      </View>

      <View style={s.row}>
        {days.map((day) => {
          const todayDone = Boolean(day.isToday && day.isComplete && doneForToday);
          const filled = day.isComplete && !todayDone;
          const todayPending = day.isToday && !day.isComplete;
          const useSuccess = doneForToday;

          return (
            <View key={day.dayKey} style={s.dayCol}>
              <View
                style={[
                  s.block,
                  filled && (useSuccess ? s.blockCompleteSuccess : s.blockComplete),
                  todayDone && s.blockTodayDone,
                  todayPending && s.blockToday,
                ]}
              />
              <Text
                style={[
                  s.dayLabel,
                  (filled || todayDone || day.isToday) &&
                    (useSuccess || todayDone
                      ? s.dayLabelSuccess
                      : s.dayLabelActive),
                ]}
              >
                {day.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.lg,
      padding: spacing.cardPadding,
      marginBottom: spacing.sectionGap,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 14,
    },
    title: {
      fontFamily: fonts.body,
      fontSize: 10,
      letterSpacing: 2,
      color: colors.subtext,
    },
    count: {
      fontFamily: fonts.mono,
      fontSize: 11,
      color: colors.subtext,
    },
    row: {
      flexDirection: "row",
      gap: 8,
    },
    dayCol: {
      flex: 1,
      alignItems: "center",
      gap: 6,
    },
    block: {
      width: "100%",
      height: 28,
      borderRadius: 8,
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: "transparent",
    },
    blockComplete: {
      backgroundColor: colors.amber,
      borderColor: colors.amber,
    },
    blockCompleteSuccess: {
      backgroundColor: colors.success,
      borderColor: colors.success,
    },
    blockToday: {
      backgroundColor: colors.amberDim,
      borderColor: colors.amberDim,
    },
    blockTodayDone: {
      backgroundColor: "rgba(16,185,129,0.3)",
      borderColor: colors.success,
    },
    dayLabel: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.muted,
    },
    dayLabelActive: {
      color: colors.amber,
    },
    dayLabelSuccess: {
      color: colors.success,
    },
  });
}
