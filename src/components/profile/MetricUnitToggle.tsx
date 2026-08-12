import { useMemo } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { fonts, ColorScheme } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";

type Props<T extends string> = {
  options: readonly T[];
  selected: T;
  onSelect: (value: T) => void;
  testIDPrefix: string;
};

export default function MetricUnitToggle<T extends string>({
  options,
  selected,
  onSelect,
  testIDPrefix,
}: Props<T>) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.row}>
      {options.map((option) => {
        const isSelected = selected === option;
        return (
          <TouchableOpacity
            key={option}
            onPress={() => onSelect(option)}
            style={[s.option, isSelected && s.optionSelected]}
            testID={`${testIDPrefix}-${option}`}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            activeOpacity={0.85}
          >
            <Text style={[s.label, isSelected && s.labelSelected]}>
              {option}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      borderRadius: 999,
      backgroundColor: colors.elevated,
      padding: 2,
      gap: 2,
    },
    option: {
      minWidth: 40,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 999,
      alignItems: "center",
      justifyContent: "center",
    },
    optionSelected: {
      backgroundColor: colors.amberDim,
    },
    label: {
      fontFamily: fonts.bodyMedium,
      fontSize: 12,
      color: colors.muted,
    },
    labelSelected: {
      color: colors.amber,
      fontFamily: fonts.bodySemi,
    },
  });
}
