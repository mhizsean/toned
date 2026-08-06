import { ReactNode, useMemo } from "react";
import {
  Text,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
  StyleProp,
  TextStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  fonts,
  amberGradientDark,
  amberGradientLight,
  primaryButtonLabelDark,
  primaryButtonLabelLight,
} from "../constants/theme";
import { useTheme } from "../context/ThemeContext";

type Props = {
  label?: string;
  children?: ReactNode;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
  /** Pill-sized header actions (e.g. SAVE) */
  compact?: boolean;
  /** Default true; set false when used in a flex row */
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  contentStyle?: StyleProp<ViewStyle>;
};

export default function PrimaryButton({
  label,
  children,
  onPress,
  disabled = false,
  testID,
  compact = false,
  fullWidth = true,
  style,
  textStyle,
  contentStyle,
}: Props) {
  const { isDark } = useTheme();
  const gradient = isDark ? amberGradientDark : amberGradientLight;
  const labelStyle = useMemo(
    () => getPrimaryButtonLabelStyle(isDark),
    [isDark],
  );

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.9}
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[
        styles.wrap,
        fullWidth && styles.fullWidth,
        disabled && styles.wrapDisabled,
        style,
      ]}
    >
      <LinearGradient
        colors={[...gradient]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[
          styles.gradient,
          !isDark && styles.gradientLight,
          compact && styles.gradientCompact,
          contentStyle,
        ]}
      >
        {children ?? (
          <Text style={[labelStyle, compact && styles.labelCompact, textStyle]}>
            {label}
          </Text>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
}

export function getPrimaryButtonLabelStyle(isDark: boolean): TextStyle {
  return {
    fontFamily: fonts.bodySemi,
    fontSize: isDark ? 14.5 : 15,
    fontWeight: "800",
    color: isDark ? primaryButtonLabelDark : primaryButtonLabelLight,
    textAlign: "center",
  };
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 14,
    overflow: "hidden",
  },
  fullWidth: {
    width: "100%",
  },
  wrapDisabled: {
    opacity: 0.45,
  },
  gradient: {
    width: "100%",
    borderRadius: 14,
    paddingVertical: 15,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  gradientLight: {
    paddingVertical: 16,
  },
  gradientCompact: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  labelCompact: {
    fontFamily: fonts.display,
    fontSize: 14,
    fontWeight: "400",
    letterSpacing: 1,
  },
});
