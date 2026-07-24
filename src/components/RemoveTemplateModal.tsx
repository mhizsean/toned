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
import { Ionicons } from "@expo/vector-icons";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";

type Props = {
  visible: boolean;
  templateTitle: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function RemoveTemplateModal({
  visible,
  templateTitle,
  onCancel,
  onConfirm,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      testID="remove-template-modal"
    >
      <Pressable
        style={s.overlay}
        onPress={onCancel}
        testID="remove-template-overlay"
      >
        <Pressable style={s.card} onPress={(e) => e.stopPropagation()}>
          <View style={s.iconWrap}>
            <Ionicons
              name="trash-outline"
              size={22}
              color={colors.destructive}
            />
          </View>
          <Text style={s.title}>Remove this template?</Text>
          <Text style={s.message}>
            “{templateTitle}” will be permanently removed from your saved
            templates.
          </Text>
          <View style={s.actions}>
            <TouchableOpacity
              style={s.cancelBtn}
              onPress={onCancel}
              activeOpacity={0.85}
              testID="remove-template-cancel"
            >
              <Text style={s.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.confirmBtn}
              onPress={onConfirm}
              activeOpacity={0.9}
              testID="remove-template-confirm"
            >
              <Text style={s.confirmText}>Confirm</Text>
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
      marginBottom: 22,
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
      flex: 1,
      borderRadius: radius.lg,
      paddingVertical: 14,
      alignItems: "center",
      backgroundColor: colors.destructive,
    },
    confirmText: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: "#FFFFFF",
    },
  });
}
