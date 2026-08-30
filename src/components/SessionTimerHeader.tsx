import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useMemo } from "react";
import { Ionicons } from "@expo/vector-icons";
import { fonts, ColorScheme } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { formatClock } from "../utils/formatDuration";

type Props = {
  elapsedSeconds: number;
  live?: boolean;
  paused?: boolean;
  onToggleTimer?: () => void;
  onDiscard?: () => void;
  /** Override label when not live (e.g. history). Defaults to SESSION. */
  statusLabel?: string;
  showDiscard?: boolean;
};

export default function SessionTimerHeader({
  elapsedSeconds,
  live = false,
  paused = false,
  onToggleTimer,
  onDiscard,
  statusLabel = "SESSION",
  showDiscard = true,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.wrap} testID="session-timer-header">
      <View style={s.topRow}>
        <View style={s.left}>
          {live ? (
            <View style={s.liveRow}>
              <View style={[s.liveDot, paused && s.pausedDot]} />
              <Text style={[s.liveLabel, paused && s.pausedLabel]}>
                {paused ? "PAUSED" : "LIVE SESSION"}
              </Text>
            </View>
          ) : (
            <Text style={s.statusLabel}>{statusLabel}</Text>
          )}
          <View style={s.clockRow}>
            <Text
              style={[s.clock, live && paused && s.clockPaused]}
              testID="session-timer-clock"
            >
              {formatClock(elapsedSeconds)}
            </Text>
            {live && onToggleTimer ? (
              <TouchableOpacity
                onPress={onToggleTimer}
                activeOpacity={0.75}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                testID="session-timer-toggle"
                accessibilityRole="button"
                accessibilityLabel={
                  paused ? "Resume session timer" : "Pause session timer"
                }
              >
                <Ionicons
                  name={paused ? "play-circle" : "pause-circle"}
                  size={44}
                  color={paused ? colors.amber : colors.subtext}
                />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {showDiscard && onDiscard ? (
          <TouchableOpacity
            style={s.discardBtn}
            onPress={onDiscard}
            activeOpacity={0.75}
            testID="session-discard"
          >
            <Text style={s.discardText}>DISCARD</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    wrap: {
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 16,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: 12,
    },
    left: {
      flex: 1,
      gap: 6,
    },
    liveRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    liveDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.liveDot,
    },
    pausedDot: {
      backgroundColor: colors.muted,
    },
    liveLabel: {
      fontFamily: fonts.bodySemi,
      fontSize: 11,
      letterSpacing: 1.4,
      color: colors.live,
    },
    pausedLabel: {
      color: colors.subtext,
    },
    statusLabel: {
      fontFamily: fonts.bodySemi,
      fontSize: 11,
      letterSpacing: 1.4,
      color: colors.subtext,
    },
    clockRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    clock: {
      fontFamily: fonts.display,
      fontSize: 56,
      lineHeight: 60,
      letterSpacing: 1,
      color: colors.amber,
    },
    clockPaused: {
      color: colors.subtext,
    },
    discardBtn: {
      marginTop: 4,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 999,
      paddingHorizontal: 14,
      paddingVertical: 8,
      backgroundColor: "transparent",
    },
    discardText: {
      fontFamily: fonts.bodySemi,
      fontSize: 11,
      letterSpacing: 1.2,
      color: colors.subtext,
    },
  });
}
