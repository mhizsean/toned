import { useMemo } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import {
  fonts,
  ColorScheme,
  primaryButtonLabelDark,
} from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";

type ChipOption<T extends string> = {
  id: T;
  label: string;
  emoji?: string;
};

type Props<T extends string> = {
  label: string;
  options: readonly ChipOption<T>[];
  selected: T | null;
  onSelect: (id: T) => void;
  testIDPrefix: string;
  /** outline = border accent (onboarding); filled = solid amber pill (profile) */
  variant?: "outline" | "filled";
};

export default function AuthChoiceChips<T extends string>({
  label,
  options,
  selected,
  onSelect,
  testIDPrefix,
  variant = "outline",
}: Props<T>) {
  const { colors, isDark } = useTheme();
  const s = useMemo(
    () => createStyles(colors, isDark, variant),
    [colors, isDark, variant],
  );

  return (
    <View>
      <Text style={s.sectionLabel}>{label}</Text>
      <View style={s.row}>
        {options.map((option) => {
          const isSelected = selected === option.id;
          return (
            <TouchableOpacity
              key={option.id}
              onPress={() => onSelect(option.id)}
              style={[s.chip, isSelected && s.chipSelected]}
              testID={`${testIDPrefix}-${option.id}`}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              activeOpacity={0.85}
            >
              <Text style={[s.chipLabel, isSelected && s.chipLabelSelected]}>
                {option.emoji ? `${option.emoji} ` : ""}
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function createStyles(
  colors: ColorScheme,
  isDark: boolean,
  variant: "outline" | "filled",
) {
  const filled = variant === "filled";
  return StyleSheet.create({
    sectionLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 1.2,
      color: colors.muted,
      marginBottom: 10,
    },
    row: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    chip: {
      flexGrow: 1,
      minHeight: 44,
      paddingHorizontal: 14,
      borderRadius: 999,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      alignItems: "center",
      justifyContent: "center",
    },
    chipSelected: filled
      ? {
          borderColor: colors.amber,
          backgroundColor: colors.amber,
        }
      : {
          borderColor: colors.amber,
          backgroundColor: colors.amberDim,
        },
    chipLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 13,
      color: colors.text,
      textAlign: "center",
    },
    chipLabelSelected: filled
      ? {
          color: isDark ? primaryButtonLabelDark : "#FFFFFF",
          fontFamily: fonts.bodySemi,
        }
      : {
          color: colors.amber,
        },
  });
}
