import { useMemo } from "react";
import { View, Text, StyleSheet, TextInput } from "react-native";
import MetricUnitToggle from "./MetricUnitToggle";
import { fonts, ColorScheme, radius } from "../../constants/theme";
import { HeightUnit, WeightUnit } from "../../types/profile";
import { useTheme } from "../../context/ThemeContext";
import {
  convertHeight,
  convertWeight,
  sanitizeHeightInput,
  sanitizeMetricInput,
} from "../../utils/metrics";

const HEIGHT_UNITS = ["cm", "ft"] as const;
const WEIGHT_UNITS = ["kg", "lbs"] as const;

type Props = {
  height: string;
  heightUnit: HeightUnit;
  weight: string;
  weightUnit: WeightUnit;
  onChangeHeight: (value: string) => void;
  onChangeHeightUnit: (unit: HeightUnit) => void;
  onChangeWeight: (value: string) => void;
  onChangeWeightUnit: (unit: WeightUnit) => void;
};

export default function ProfileBodyMetricsSection({
  height,
  heightUnit,
  weight,
  weightUnit,
  onChangeHeight,
  onChangeHeightUnit,
  onChangeWeight,
  onChangeWeightUnit,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.section} testID="profile-body-metrics">
      <View>
        <Text style={s.sectionTitle}>BODY METRICS</Text>
        <Text style={s.sectionSub}>Optional · Helps with progress tracking</Text>
      </View>

      <View style={s.row}>
        <View style={s.metric}>
          <Text style={s.metricLabel}>HEIGHT</Text>
          <View style={s.metricControls}>
            <TextInput
              style={s.input}
              value={height}
              onChangeText={(value) =>
                onChangeHeight(sanitizeHeightInput(value, heightUnit))
              }
              placeholder={heightUnit === "ft" ? "5'8" : "—"}
              placeholderTextColor={colors.muted}
              keyboardType={
                heightUnit === "ft" ? "numbers-and-punctuation" : "decimal-pad"
              }
              selectionColor={colors.amber}
              testID="profile-height-input"
              accessibilityLabel="Height"
            />
            <MetricUnitToggle
              options={HEIGHT_UNITS}
              selected={heightUnit}
              testIDPrefix="profile-height-unit"
              onSelect={(unit) => {
                onChangeHeight(convertHeight(height, heightUnit, unit));
                onChangeHeightUnit(unit);
              }}
            />
          </View>
        </View>

        <View style={s.metric}>
          <Text style={s.metricLabel}>WEIGHT</Text>
          <View style={s.metricControls}>
            <TextInput
              style={s.input}
              value={weight}
              onChangeText={(value) =>
                onChangeWeight(sanitizeMetricInput(value))
              }
              placeholder="—"
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              selectionColor={colors.amber}
              testID="profile-weight-input"
              accessibilityLabel="Weight"
            />
            <MetricUnitToggle
              options={WEIGHT_UNITS}
              selected={weightUnit}
              testIDPrefix="profile-weight-unit"
              onSelect={(unit) => {
                onChangeWeight(convertWeight(weight, weightUnit, unit));
                onChangeWeightUnit(unit);
              }}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    section: {
      gap: 14,
    },
    sectionTitle: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 1.4,
      color: colors.muted,
    },
    sectionSub: {
      marginTop: 4,
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.muted,
    },
    row: {
      flexDirection: "row",
      gap: 12,
    },
    metric: {
      flex: 1,
      gap: 8,
    },
    metricLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 1.2,
      color: colors.muted,
    },
    metricControls: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    input: {
      flex: 1,
      minHeight: 48,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      paddingHorizontal: 12,
      fontFamily: fonts.body,
      fontSize: 16,
      color: colors.text,
    },
  });
}
