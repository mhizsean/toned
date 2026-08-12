import { useMemo, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
} from "react-native";
import { fonts, ColorScheme, radius } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { OTP_LENGTH, sanitizeOtp } from "../../utils/otp";

type Props = {
  value: string;
  onChange: (code: string) => void;
  error?: boolean;
  testID?: string;
};

export default function OtpCodeInput({
  value,
  onChange,
  error = false,
  testID,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const inputRef = useRef<TextInput>(null);
  const digits = value.padEnd(OTP_LENGTH).slice(0, OTP_LENGTH);

  return (
    <Pressable
      onPress={() => inputRef.current?.focus()}
      accessibilityRole="none"
    >
      <View style={s.row}>
        {Array.from({ length: OTP_LENGTH }, (_, index) => {
          const digit = digits[index]?.trim() ? digits[index] : "";
          const isActive = index === Math.min(value.length, OTP_LENGTH - 1);
          const isFilled = digit.length > 0;
          return (
            <View
              key={index}
              style={[
                s.box,
                (isFilled || isActive) && s.boxActive,
                error && s.boxError,
              ]}
            >
              <Text style={s.digit}>{digit}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) => onChange(sanitizeOtp(text))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={OTP_LENGTH}
        caretHidden
        autoFocus
        accessibilityLabel="Verification code"
        testID={testID}
        style={s.hiddenInput}
      />
    </Pressable>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      gap: 8,
    },
    box: {
      flex: 1,
      height: 56,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      alignItems: "center",
      justifyContent: "center",
    },
    boxActive: {
      borderColor: colors.amber,
    },
    boxError: {
      borderColor: colors.destructive,
    },
    digit: {
      fontFamily: fonts.monoBold,
      fontSize: 22,
      color: colors.text,
    },
    hiddenInput: {
      ...StyleSheet.absoluteFillObject,
      opacity: 0.02,
      color: "transparent",
    },
  });
}
