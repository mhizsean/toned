import { useMemo } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { fonts, ColorScheme, radius } from "../../constants/theme";
import { TRAINING_GOALS, TrainingGoalId } from "../../constants/onboarding";
import { useTheme } from "../../context/ThemeContext";

type Props = {
  selected: TrainingGoalId[];
  onToggle: (id: TrainingGoalId) => void;
};

export default function TrainingGoalGrid({ selected, onToggle }: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View>
      <Text style={s.sectionLabel}>WHAT ARE YOU TRAINING FOR?</Text>
      <View style={s.grid}>
        {TRAINING_GOALS.map((goal) => {
          const isSelected = selected.includes(goal.id);
          return (
            <TouchableOpacity
              key={goal.id}
              onPress={() => onToggle(goal.id)}
              style={[s.card, isSelected && s.cardSelected]}
              testID={`auth-goal-${goal.id}`}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              activeOpacity={0.85}
            >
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
    },
    cardSelected: {
      borderColor: colors.amber,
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
