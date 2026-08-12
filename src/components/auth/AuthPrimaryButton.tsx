import { useMemo } from "react";
import {
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ViewStyle,
  StyleProp,
} from "react-native";
import {
  fonts,
  ColorScheme,
  primaryButtonLabelDark,
  primaryButtonLabelLight,
} from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
};

export default function AuthPrimaryButton({
  label,
  onPress,
  disabled = false,
  testID,
  style,
}: Props) {
  const { colors, isDark } = useTheme();
  const s = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.9}
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[s.button, disabled ? s.buttonDisabled : s.buttonEnabled, style]}
    >
      <Text style={[s.label, disabled ? s.labelDisabled : s.labelEnabled]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function createStyles(colors: ColorScheme, isDark: boolean) {
  return StyleSheet.create({
    button: {
      width: "100%",
      minHeight: 56,
      borderRadius: 999,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 16,
    },
    buttonEnabled: {
      backgroundColor: colors.amber,
      ...Platform.select({
        ios: {
          shadowColor: colors.amber,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.4,
          shadowRadius: 12,
        },
        android: {
          elevation: 6,
        },
        default: {},
      }),
    },
    buttonDisabled: {
      backgroundColor: colors.elevated,
    },
    label: {
      fontFamily: fonts.display,
      fontSize: 22,
      letterSpacing: 1.2,
      textAlign: "center",
    },
    labelEnabled: {
      color: isDark ? primaryButtonLabelDark : primaryButtonLabelLight,
    },
    labelDisabled: {
      color: colors.muted,
    },
  });
}
