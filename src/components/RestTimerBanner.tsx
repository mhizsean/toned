import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useMemo } from "react";
import { ColorScheme, fonts } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { formatRestCountdown } from "../utils/restTimer";

type Props = {
  remainingSeconds: number;
  totalSeconds: number;
  onSkip: () => void;
};

export default function RestTimerBanner({
  remainingSeconds,
  totalSeconds,
  onSkip,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const progress =
    totalSeconds > 0
      ? Math.min(1, Math.max(0, remainingSeconds / totalSeconds))
      : 0;

  return (
    <View style={s.wrap} testID="rest-timer-banner">
      <View style={s.topRow}>
        <Text style={s.label}>
          REST{"  "}
          <Text style={s.countdown} testID="rest-timer-countdown">
            {formatRestCountdown(remainingSeconds)}
          </Text>
        </Text>
        <TouchableOpacity
          onPress={onSkip}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="skip-rest"
        >
          <Text style={s.actionText}>Skip</Text>
        </TouchableOpacity>
      </View>
      <View style={s.track}>
        <View style={[s.fill, { flex: progress }]} />
        <View style={{ flex: Math.max(0.0001, 1 - progress) }} />
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    wrap: {
      marginHorizontal: 20,
      marginTop: 4,
      marginBottom: 8,
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderRadius: 12,
      backgroundColor: colors.activeBanner,
      borderWidth: 1,
      borderColor: colors.amberDim,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 10,
    },
    label: {
      fontFamily: fonts.mono,
      fontSize: 11,
      color: colors.muted,
      letterSpacing: 1,
    },
    countdown: {
      fontFamily: fonts.monoMedium,
      fontSize: 18,
      color: colors.amber,
      letterSpacing: 0.5,
    },
    actionText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 13,
      color: colors.amber,
    },
    track: {
      flexDirection: "row",
      height: 4,
      borderRadius: 2,
      overflow: "hidden",
      backgroundColor: colors.elevated,
    },
    fill: {
      backgroundColor: colors.amber,
      borderRadius: 2,
    },
  });
}
