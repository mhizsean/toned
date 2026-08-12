import { useMemo } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  fonts,
  ColorScheme,
  radius,
  primaryButtonLabelDark,
} from "../../constants/theme";
import { TRAINING_GOALS, TrainingGoalId } from "../../constants/onboarding";
import { useTheme } from "../../context/ThemeContext";

type Props = {
  selected: TrainingGoalId[];
  onToggle: (id: TrainingGoalId) => void;
  label?: string;
  showCheck?: boolean;
  testIDPrefix?: string;
};

export default function TrainingGoalGrid({
  selected,
  onToggle,
  label = "WHAT ARE YOU TRAINING FOR?",
  showCheck = false,
  testIDPrefix = "auth-goal",
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View>
      <Text style={s.sectionLabel}>{label}</Text>
      <View style={s.grid}>
        {TRAINING_GOALS.map((goal) => {
          const isSelected = selected.includes(goal.id);
          return (
            <TouchableOpacity
              key={goal.id}
              onPress={() => onToggle(goal.id)}
              style={[s.card, isSelected && s.cardSelected]}
              testID={`${testIDPrefix}-${goal.id}`}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              activeOpacity={0.85}
            >
              {showCheck && isSelected ? (
                <View style={s.checkBadge}>
                  <Ionicons
                    name="checkmark"
                    size={12}
                    color={primaryButtonLabelDark}
                  />
                </View>
              ) : null}
              <Text style={s.emoji}>{goal.emoji}</Text>
              <Text style={[s.label, isSelected && s.labelSelected]}>
                {goal.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    sectionLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 1.2,
      color: colors.muted,
      marginBottom: 10,
    },
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
    },
    card: {
      width: "47%",
      flexGrow: 1,
      minHeight: 108,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 18,
      paddingHorizontal: 8,
      gap: 8,
      position: "relative",
    },
    cardSelected: {
      borderColor: colors.amber,
    },
    checkBadge: {
      position: "absolute",
      top: 8,
      right: 8,
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: colors.amber,
      alignItems: "center",
      justifyContent: "center",
    },
    emoji: {
      fontSize: 28,
    },
    label: {
      fontFamily: fonts.bodyMedium,
      fontSize: 13,
      color: colors.text,
      textAlign: "center",
    },
    labelSelected: {
      color: colors.amber,
    },
  });
}
