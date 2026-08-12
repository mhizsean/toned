import { View, Text, StyleSheet } from "react-native";
import { fonts } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import {
  getPasswordStrength,
  PASSWORD_STRENGTH_BARS,
  PASSWORD_STRENGTH_LABEL,
} from "../../utils/authForm";

type Props = {
  password: string;
};

const BAR_COUNT = 3;

export default function PasswordStrengthMeter({ password }: Props) {
  const { colors } = useTheme();
  const strength = getPasswordStrength(password);

  if (strength === "empty") return null;

  const filled = PASSWORD_STRENGTH_BARS[strength];
  const fillColor =
    strength === "weak"
      ? colors.destructive
      : strength === "strong"
        ? colors.success
        : colors.amber;

  return (
    <View
      testID="password-strength"
      accessibilityLabel={`Password ${PASSWORD_STRENGTH_LABEL[strength]}`}
    >
      <View style={styles.track}>
        {Array.from({ length: BAR_COUNT }, (_, index) => (
          <View
            key={index}
            style={[
              styles.bar,
              { backgroundColor: index < filled ? fillColor : colors.elevated },
            ]}
          />
        ))}
      </View>
      <Text style={[styles.label, { color: fillColor }]}>
        {PASSWORD_STRENGTH_LABEL[strength]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    gap: 6,
    marginTop: 10,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  label: {
    marginTop: 6,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
  },
});
