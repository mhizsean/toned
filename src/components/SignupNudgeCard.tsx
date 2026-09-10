import { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ColorScheme, fonts, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import PrimaryButton from "./PrimaryButton";

type Props = {
  onSignUp: () => void;
  onDismiss: () => void;
};

export default function SignupNudgeCard({ onSignUp, onDismiss }: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.card} testID="signup-nudge-card">
      <Text style={s.title}>SAVE YOUR PROGRESS</Text>
      <Text style={s.body}>
        Create a free account to back up workouts and sync across devices.
      </Text>
      <PrimaryButton
        label="SIGN UP"
        onPress={onSignUp}
        testID="signup-nudge-signup"
      />
      <TouchableOpacity
        onPress={onDismiss}
        accessibilityRole="button"
        testID="signup-nudge-dismiss"
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Text style={s.dismiss}>Not now</Text>
      </TouchableOpacity>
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
      gap: 12,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 28,
      letterSpacing: 2,
      color: colors.text,
      lineHeight: 30,
    },
    body: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.subtext,
    },
    dismiss: {
      fontFamily: fonts.mono,
      fontSize: 11,
      letterSpacing: 1,
      color: colors.muted,
      textAlign: "center",
      paddingVertical: 4,
    },
  });
}
