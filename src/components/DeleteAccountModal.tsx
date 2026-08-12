import { useEffect, useMemo, useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  TextInput,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";

export const DELETE_ACCOUNT_CONFIRM_WORD = "DELETE";

const WARNING_ITEMS = [
  "Your workout history",
  "Your training plans",
  "Your exercise library",
  "All account data",
] as const;

type Props = {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function DeleteAccountModal({
  visible,
  onCancel,
  onConfirm,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [confirmText, setConfirmText] = useState("");

  useEffect(() => {
    if (visible) {
      setConfirmText("");
    }
  }, [visible]);

  const canDelete =
    confirmText.trim().toUpperCase() === DELETE_ACCOUNT_CONFIRM_WORD;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      testID="delete-account-modal"
    >
      <Pressable
        style={s.overlay}
        onPress={onCancel}
        testID="delete-account-overlay"
      >
        <Pressable style={s.card} onPress={(e) => e.stopPropagation()}>
          <View style={s.iconWrap}>
            <Ionicons
              name="warning-outline"
              size={22}
              color={colors.destructive}
            />
          </View>
          <Text style={s.title}>Delete account?</Text>
          <Text style={s.message}>
            This permanently removes your account. You will lose:
          </Text>

          <View style={s.warningList}>
            {WARNING_ITEMS.map((item) => (
              <View key={item} style={s.warningRow}>
                <Text style={s.warningBullet}>•</Text>
                <Text style={s.warningText}>{item}</Text>
              </View>
            ))}
          </View>

          <Text style={s.confirmLabel}>
            Type {DELETE_ACCOUNT_CONFIRM_WORD} to confirm
          </Text>
          <TextInput
            style={s.input}
            value={confirmText}
            onChangeText={setConfirmText}
            placeholder={DELETE_ACCOUNT_CONFIRM_WORD}
            placeholderTextColor={colors.muted}
            autoCapitalize="characters"
            autoCorrect={false}
            selectionColor={colors.destructive}
            testID="delete-account-confirm-input"
            accessibilityLabel={`Type ${DELETE_ACCOUNT_CONFIRM_WORD} to confirm`}
          />

          <View style={s.actions}>
            <TouchableOpacity
              style={s.cancelBtn}
              onPress={onCancel}
              activeOpacity={0.85}
              testID="delete-account-cancel"
            >
              <Text style={s.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.confirmBtn, !canDelete && s.confirmBtnDisabled]}
              onPress={() => {
                if (!canDelete) return;
                onConfirm();
              }}
              disabled={!canDelete}
              activeOpacity={0.9}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canDelete }}
              testID="delete-account-confirm"
            >
              <Text
                style={[s.confirmText, !canDelete && s.confirmTextDisabled]}
              >
                DELETE MY ACCOUNT
              </Text>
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
      alignSelf: "center",
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: "rgba(239,68,68,0.14)",
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 16,
    },
    title: {
      fontFamily: fonts.bodySemi,
      fontSize: 18,
      color: colors.text,
      textAlign: "center",
      marginBottom: 10,
    },
    message: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.subtext,
      textAlign: "center",
      marginBottom: 12,
    },
    warningList: {
      alignSelf: "stretch",
      backgroundColor: colors.pillBackground,
      borderRadius: radius.lg,
      paddingVertical: 12,
      paddingHorizontal: 14,
      gap: 8,
      marginBottom: 18,
    },
    warningRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
    },
    warningBullet: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.destructive,
      lineHeight: 20,
    },
    warningText: {
      flex: 1,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
    },
    confirmLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 1.1,
      color: colors.muted,
      marginBottom: 8,
      textTransform: "uppercase",
    },
    input: {
      alignSelf: "stretch",
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      backgroundColor: colors.elevated,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      letterSpacing: 1.5,
      color: colors.text,
      marginBottom: 18,
    },
    actions: {
      flexDirection: "column",
      gap: 10,
      width: "100%",
    },
    cancelBtn: {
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
      borderRadius: radius.lg,
      paddingVertical: 14,
      alignItems: "center",
      backgroundColor: colors.destructive,
    },
    confirmBtnDisabled: {
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.border,
    },
    confirmText: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      letterSpacing: 0.6,
      color: "#FFFFFF",
    },
    confirmTextDisabled: {
      color: colors.muted,
    },
  });
}
