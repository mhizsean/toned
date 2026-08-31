import { useMemo } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { ColorScheme, fonts, radius } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { DAILY_NUDGE_LIMIT } from "../../data/buddySnapshots";
import { buddyFirstName, nudgesLeft } from "../../utils/buddy";

type Props = {
  visible: boolean;
  buddyName: string;
  nudgesUsed: number;
  nudgeLimit?: number;
  onDismiss: () => void;
};

export default function BuddyNudgeSentModal({
  visible,
  buddyName,
  nudgesUsed,
  nudgeLimit = DAILY_NUDGE_LIMIT,
  onDismiss,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const left = nudgesLeft(nudgesUsed, nudgeLimit);
  const progress = Math.min(1, left / nudgeLimit);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <Pressable
        style={s.overlay}
        onPress={onDismiss}
        testID="buddy-nudge-sent"
      >
        <Pressable style={s.card} onPress={onDismiss}>
          <Text style={s.emoji}>💪</Text>
          <Text style={s.title}>Nudge sent!</Text>
          <Text style={s.sub}>
            {buddyFirstName(buddyName)} will see your nudge
          </Text>
          <View style={s.meter}>
            <Text style={s.meterLabel}>
              {left}/{nudgeLimit} nudges left today
            </Text>
            <View style={s.track}>
              <View style={[s.fill, { width: `${progress * 100}%` }]} />
            </View>
          </View>
          <Text style={s.hint}>Tap anywhere to dismiss</Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: colors.bgOverlay,
      alignItems: "center",
      justifyContent: "center",
      padding: 28,
    },
    card: {
      width: "100%",
      backgroundColor: colors.surface,
      borderRadius: 28,
      paddingHorizontal: 24,
      paddingTop: 28,
      paddingBottom: 22,
      alignItems: "center",
    },
    emoji: {
      fontSize: 40,
      marginBottom: 12,
    },
    title: {
      fontFamily: fonts.bodySemi,
      fontSize: 22,
      color: colors.text,
    },
    sub: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.subtext,
      marginTop: 6,
    },
    meter: {
      alignSelf: "stretch",
      backgroundColor: colors.background,
      borderRadius: radius.xl,
      padding: 14,
      marginTop: 20,
    },
    meterLabel: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.text,
      textAlign: "center",
      marginBottom: 10,
    },
    track: {
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.elevated,
      overflow: "hidden",
    },
    fill: {
      height: "100%",
      backgroundColor: colors.amber,
      borderRadius: 3,
    },
    hint: {
      marginTop: 16,
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.muted,
    },
  });
}
