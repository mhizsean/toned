import { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { fonts, ColorScheme, radius } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { PROFILE_HINTS } from "../../content/profileHints";

type Props = {
  bodyGoal: string;
  bodyGoalDate: string;
  onChangeBodyGoal: (value: string) => void;
  onChangeBodyGoalDate: (value: string) => void;
};

export default function ProfileBodyGoalSection({
  bodyGoal,
  bodyGoalDate,
  onChangeBodyGoal,
  onChangeBodyGoalDate,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [goalFocused, setGoalFocused] = useState(false);
  const [dateFocused, setDateFocused] = useState(false);

  return (
    <View style={s.section} testID="profile-body-goal">
      <View>
        <Text style={s.sectionTitle}>BODY GOAL (Optional)</Text>
        <Text style={s.sectionSub}>{PROFILE_HINTS.bodyGoal}</Text>
      </View>

      <TextInput
        style={[s.input, goalFocused && s.inputFocused]}
        value={bodyGoal}
        onChangeText={onChangeBodyGoal}
        placeholder="e.g. Lose 5kg by December 2026"
        placeholderTextColor={colors.muted}
        onFocus={() => setGoalFocused(true)}
        onBlur={() => setGoalFocused(false)}
        selectionColor={colors.amber}
        testID="profile-body-goal-input"
        accessibilityLabel="Body goal"
      />

      <View style={[s.dateField, dateFocused && s.inputFocused]}>
        <Ionicons name="calendar-outline" size={18} color={colors.subtext} />
        <TextInput
          style={s.dateInput}
          value={bodyGoalDate}
          onChangeText={onChangeBodyGoalDate}
          placeholder="Target date (optional)"
          placeholderTextColor={colors.muted}
          onFocus={() => setDateFocused(true)}
          onBlur={() => setDateFocused(false)}
          selectionColor={colors.amber}
          testID="profile-body-goal-date-input"
          accessibilityLabel="Target date"
        />
        {bodyGoalDate ? (
          <TouchableOpacity
            onPress={() => onChangeBodyGoalDate("")}
            accessibilityLabel="Clear target date"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            testID="profile-body-goal-date-clear"
          >
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    section: {
      gap: 12,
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
    input: {
      minHeight: 52,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      paddingHorizontal: 16,
      fontFamily: fonts.body,
      fontSize: 15,
      color: colors.text,
    },
    inputFocused: {
      borderColor: colors.amber,
    },
    dateField: {
      minHeight: 52,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      paddingHorizontal: 14,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    dateInput: {
      flex: 1,
      fontFamily: fonts.body,
      fontSize: 15,
      color: colors.text,
      paddingVertical: 14,
    },
  });
}
