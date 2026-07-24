import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  Platform,
} from "react-native";
import { useMemo } from "react";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { SessionTemplate } from "../data/sessionTemplates";
import { pluralize } from "../utils/text";

type Props = {
  visible: boolean;
  template: SessionTemplate;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function StartSessionModal({
  visible,
  template,
  onCancel,
  onConfirm,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  const exerciseCount = template.exercises.length;
  const setCount = template.exercises.reduce(
    (total, exercise) => total + exercise.sets,
    0,
  );
  const durationLabel = `~${template.durationMin}m`;
  const subtitle = `${template.title} · ${pluralize(exerciseCount, "exercise")} · ~${template.durationMin} min`;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      testID="start-session-modal"
    >
      <Pressable
        style={s.overlay}
        onPress={onCancel}
        testID="start-session-overlay"
      >
        <Pressable style={s.card} onPress={(e) => e.stopPropagation()}>
          <View style={s.iconWrap}>
            <Text style={s.emoji}>{template.emoji}</Text>
          </View>
          <Text style={s.title}>Start this session?</Text>
          <Text style={s.subtitle}>{subtitle}</Text>

          <View style={s.stats}>
            <View style={s.stat}>
              <Text style={s.statValue}>{exerciseCount}</Text>
              <Text style={s.statLabel}>EXERCISES</Text>
            </View>
            <View style={s.statDivider} />
            <View style={s.stat}>
              <Text style={s.statValue}>{setCount}</Text>
              <Text style={s.statLabel}>SETS</Text>
            </View>
            <View style={s.statDivider} />
            <View style={s.stat}>
              <Text style={s.statValue}>{durationLabel}</Text>
              <Text style={s.statLabel}>DURATION</Text>
            </View>
          </View>

          <View style={s.actions}>
            <TouchableOpacity
              style={s.cancelBtn}
              onPress={onCancel}
              activeOpacity={0.85}
              testID="start-session-cancel"
            >
              <Text style={s.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.confirmBtn}
              onPress={onConfirm}
              activeOpacity={0.9}
              testID="start-session-confirm"
            >
              <Text style={s.confirmText}>Start Session</Text>
            </TouchableOpacity>
          </View>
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
      paddingHorizontal: spacing.screenPadding,
    },
    card: {
      width: "100%",
      maxWidth: 340,
      backgroundColor: colors.surface,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 22,
      paddingTop: 26,
      paddingBottom: 18,
      alignItems: "center",
      ...Platform.select({
        ios: {
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 12 },
          shadowOpacity: 0.18,
          shadowRadius: 24,
        },
        android: {
          elevation: 8,
        },
        default: {},
      }),
    },
    iconWrap: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.amberDim,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 16,
    },
    emoji: {
      fontSize: 26,
    },
    title: {
      fontFamily: fonts.bodySemi,
      fontSize: 18,
      color: colors.text,
      textAlign: "center",
      marginBottom: 8,
    },
    subtitle: {
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.subtext,
      textAlign: "center",
      marginBottom: 20,
    },
    stats: {
      flexDirection: "row",
      alignItems: "center",
      width: "100%",
      backgroundColor: colors.pillBackground,
      borderRadius: radius.lg,
      paddingVertical: 14,
      marginBottom: 20,
    },
    stat: {
      flex: 1,
      alignItems: "center",
    },
    statDivider: {
      width: StyleSheet.hairlineWidth,
      alignSelf: "stretch",
      backgroundColor: colors.border,
    },
    statValue: {
      fontFamily: fonts.bodySemi,
      fontSize: 22,
      color: colors.text,
      marginBottom: 4,
    },
    statLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 10,
      letterSpacing: 1,
      color: colors.muted,
    },
    actions: {
      flexDirection: "row",
      gap: 10,
      width: "100%",
    },
    cancelBtn: {
      flex: 1,
      borderRadius: radius.lg,
      paddingVertical: 14,
      alignItems: "center",
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cancelText: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: colors.text,
    },
    confirmBtn: {
      flex: 1.15,
      borderRadius: radius.lg,
      paddingVertical: 14,
      alignItems: "center",
      backgroundColor: colors.amber,
    },
    confirmText: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: "#0A0A0A",
    },
  });
}
