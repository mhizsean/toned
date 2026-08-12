import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";
import AuthChoiceChips from "../../components/auth/AuthChoiceChips";
import AuthTextArea from "../../components/auth/AuthTextArea";
import {
  EXPERIENCE_LEVELS,
  ExperienceLevelId,
  WORKOUT_FREQUENCIES,
  WorkoutFrequencyId,
} from "../../constants/onboarding";
import { fonts } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";

export default function MoreAboutYouScreen() {
  const { colors } = useTheme();
  const [frequency, setFrequency] = useState<WorkoutFrequencyId | null>(null);
  const [experience, setExperience] = useState<ExperienceLevelId | null>(null);
  const [limitations, setLimitations] = useState("");

  const finishOnboarding = () => {
    router.replace("/");
  };

  return (
    <AuthScreenShell
      title="A BIT MORE ABOUT YOU"
      subtitle="Optional but helpful"
      showBack={false}
      progress={{ current: 2, total: 2 }}
      testID="auth-more-about-you"
      cta={
        <View style={styles.ctaBlock}>
          <AuthPrimaryButton
            label="LET'S GO →"
            onPress={finishOnboarding}
            testID="auth-more-about-you-submit"
          />
          <TouchableOpacity
            onPress={finishOnboarding}
            testID="auth-more-about-you-skip"
            accessibilityRole="button"
            accessibilityLabel="Skip for now"
            style={styles.skip}
          >
            <Text style={[styles.skipLabel, { color: colors.subtext }]}>
              Skip for now
            </Text>
          </TouchableOpacity>
        </View>
      }
    >
      <AuthChoiceChips
        label="HOW OFTEN DO YOU WORK OUT?"
        options={WORKOUT_FREQUENCIES}
        selected={frequency}
        onSelect={setFrequency}
        testIDPrefix="auth-frequency"
      />

      <AuthChoiceChips
        label="EXPERIENCE LEVEL"
        options={EXPERIENCE_LEVELS}
        selected={experience}
        onSelect={setExperience}
        testIDPrefix="auth-experience"
      />

      <AuthTextArea
        label="ANY INJURIES OR LIMITATIONS?"
        value={limitations}
        onChangeText={setLimitations}
        placeholder="e.g. Lower back pain, knee issues"
        optional
        testID="auth-onboarding-limitations"
      />
    </AuthScreenShell>
  );
}

const styles = StyleSheet.create({
  ctaBlock: {
    gap: 14,
  },
  skip: {
    alignSelf: "center",
    paddingVertical: 4,
  },
  skipLabel: {
    fontFamily: fonts.body,
    fontSize: 14,
  },
});
