import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ColorScheme, fonts, radius, spacing } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import {
  formatKgVolume,
  WeeklyVolumePoint,
} from "../../utils/weeklyVolume";
import SparkBars from "./SparkBars";

type Props = {
  weeks: WeeklyVolumePoint[];
};

export default function VolumeTrendCard({ weeks }: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const current = weeks.find((week) => week.isCurrent) ?? weeks[weeks.length - 1];
  const hasVolume = weeks.some((week) => week.kgVolume > 0);

  return (
    <View style={s.card} testID="records-volume-card">
      <View style={s.header}>
        <Text style={s.title}>WEEKLY VOLUME</Text>
        <Text style={s.count}>
          {formatKgVolume(current?.kgVolume ?? 0)} this week
        </Text>
      </View>
      {hasVolume ? (
        <SparkBars
          values={weeks.map((week) => week.kgVolume)}
          labels={weeks.map((week) => week.tick)}
          testID="records-volume-bars"
        />
      ) : (
        <Text style={s.empty} testID="records-volume-empty">
          Log loaded sets to see week-by-week volume
        </Text>
      )}
      <Text style={s.hint}>kg × reps from loaded sets</Text>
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
      marginBottom: spacing.itemGap,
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
    empty: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
      marginBottom: 8,
    },
    hint: {
      fontFamily: fonts.mono,
      fontSize: 9,
      color: colors.muted,
      letterSpacing: 0.4,
      marginTop: 10,
    },
  });
}
