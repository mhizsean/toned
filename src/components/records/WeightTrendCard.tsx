import { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ColorScheme, fonts, radius, spacing } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { WeightUnit } from "../../types/profile";
import {
  formatWeighIn,
  formatWeightDelta,
  WeighIn,
} from "../../utils/weightLog";
import SparkBars from "./SparkBars";

const TREND_POINTS = 8;

type Props = {
  entries: WeighIn[];
  unit: WeightUnit;
  bodyGoal: string;
  bodyGoalDate: string;
  onLogPress: () => void;
};

export default function WeightTrendCard({
  entries,
  unit,
  bodyGoal,
  bodyGoalDate,
  onLogPress,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const visible = entries.slice(-TREND_POINTS);
  const latest = entries[entries.length - 1];
  const first = entries[0];
  const delta =
    latest && first
      ? formatWeightDelta(first.weightKg, latest.weightKg, unit)
      : null;
  const goalLine = [bodyGoal.trim(), bodyGoalDate.trim()]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={s.card} testID="records-weight-card">
      <View style={s.header}>
        <Text style={s.title}>BODY WEIGHT</Text>
        <TouchableOpacity
          onPress={onLogPress}
          accessibilityRole="button"
          testID="records-log-weight"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={s.log}>LOG WEIGHT</Text>
        </TouchableOpacity>
      </View>

      {latest ? (
        <>
          <View style={s.currentRow}>
            <Text style={s.current} testID="records-weight-current">
              {formatWeighIn(latest.weightKg, unit)}
            </Text>
            {delta ? (
              <Text style={s.delta} testID="records-weight-delta">
                {delta}
              </Text>
            ) : null}
          </View>
          {visible.length > 1 ? (
            <SparkBars
              values={visible.map((entry) => entry.weightKg)}
              testID="records-weight-bars"
            />
          ) : (
            <Text style={s.empty}>Log another weigh-in to see a trend</Text>
          )}
        </>
      ) : (
        <Text style={s.empty} testID="records-weight-empty">
          Log a weigh-in to start a trend
        </Text>
      )}

      {goalLine ? <Text style={s.goal}>{goalLine}</Text> : null}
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
    log: {
      fontFamily: fonts.mono,
      fontSize: 10,
      letterSpacing: 1,
      color: colors.amber,
    },
    currentRow: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: 10,
      marginBottom: 12,
    },
    current: {
      fontFamily: fonts.mono,
      fontSize: 24,
      fontWeight: "600",
      color: colors.amber,
      lineHeight: 26,
    },
    delta: {
      fontFamily: fonts.mono,
      fontSize: 12,
      color: colors.subtext,
    },
    empty: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
    },
    goal: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.muted,
      marginTop: 12,
    },
  });
}
