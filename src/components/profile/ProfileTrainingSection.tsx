import { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import AuthChoiceChips from "../auth/AuthChoiceChips";
import TrainingGoalGrid from "../auth/TrainingGoalGrid";
import {
  EXPERIENCE_LEVELS,
  ExperienceLevelId,
  SESSION_LENGTHS,
  SessionLengthId,
  TrainingGoalId,
  WORKOUT_FREQUENCIES,
  WorkoutFrequencyId,
} from "../../constants/onboarding";
import { fonts, ColorScheme } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { toggleTrainingGoal } from "../../utils/onboarding";
import { PROFILE_HINTS } from "../../content/profileHints";

type Props = {
  goals: TrainingGoalId[];
  experience: ExperienceLevelId | null;
  frequency: WorkoutFrequencyId | null;
  sessionLength: SessionLengthId | null;
  onChangeGoals: (goals: TrainingGoalId[]) => void;
  onChangeExperience: (id: ExperienceLevelId) => void;
  onChangeFrequency: (id: WorkoutFrequencyId) => void;
  onChangeSessionLength: (id: SessionLengthId) => void;
};

export default function ProfileTrainingSection({
  goals,
  experience,
  frequency,
  sessionLength,
  onChangeGoals,
  onChangeExperience,
  onChangeFrequency,
  onChangeSessionLength,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.section} testID="profile-training">
      <View>
        <Text style={s.sectionTitle}>TRAINING PROFILE</Text>
        <Text style={s.sectionSub}>{PROFILE_HINTS.training}</Text>
      </View>

      <TrainingGoalGrid
        label="PRIMARY GOAL"
        selected={goals}
        showCheck
        testIDPrefix="profile-goal"
        onToggle={(id) => onChangeGoals(toggleTrainingGoal(goals, id))}
      />

      <AuthChoiceChips
        label="EXPERIENCE LEVEL (Recommended)"
        options={EXPERIENCE_LEVELS}
        selected={experience}
        onSelect={onChangeExperience}
        testIDPrefix="profile-experience"
        variant="filled"
      />

      <AuthChoiceChips
        label="WORKOUT FREQUENCY"
        options={WORKOUT_FREQUENCIES}
        selected={frequency}
        onSelect={onChangeFrequency}
        testIDPrefix="profile-frequency"
        variant="filled"
      />

      <AuthChoiceChips
        label="SESSION LENGTH (Optional)"
        options={SESSION_LENGTHS}
        selected={sessionLength}
        onSelect={onChangeSessionLength}
        testIDPrefix="profile-session-length"
        variant="filled"
      />
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    section: {
      gap: 18,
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
  });
}
