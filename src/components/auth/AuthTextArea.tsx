import { useMemo, useState } from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { fonts, ColorScheme, radius } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";

type Props = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  optional?: boolean;
  maxLength?: number;
  showCounter?: boolean;
  testID?: string;
};

export default function AuthTextArea({
  label,
  value,
  onChangeText,
  placeholder,
  optional = false,
  maxLength,
  showCounter = false,
  testID,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [focused, setFocused] = useState(false);

  return (
    <View testID={testID}>
      <View style={s.labelRow}>
        <Text style={s.label}>{label}</Text>
        {optional ? <Text style={s.optional}>Optional</Text> : null}
      </View>
      <View style={[s.inputWrap, focused && s.inputFocused]}>
        <TextInput
          style={s.input}
          value={value}
          onChangeText={(text) =>
            onChangeText(
              maxLength != null ? text.slice(0, maxLength) : text,
            )
          }
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          multiline
          textAlignVertical="top"
          maxLength={maxLength}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          selectionColor={colors.amber}
          accessibilityLabel={label}
          testID={testID ? `${testID}-input` : undefined}
        />
        {showCounter && maxLength != null ? (
          <Text style={s.counter} testID={testID ? `${testID}-counter` : undefined}>
            {value.length}/{maxLength}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    labelRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    label: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 1.2,
      color: colors.muted,
      flex: 1,
      marginRight: 12,
    },
    optional: {
      fontFamily: fonts.body,
      fontSize: 11,
      color: colors.muted,
    },
    inputWrap: {
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      minHeight: 110,
      paddingHorizontal: 16,
      paddingTop: 14,
      paddingBottom: 10,
    },
    inputFocused: {
      borderColor: colors.amber,
    },
    input: {
      minHeight: 80,
      fontFamily: fonts.body,
      fontSize: 15,
      color: colors.text,
      padding: 0,
    },
    counter: {
      alignSelf: "flex-end",
      marginTop: 6,
      fontFamily: fonts.body,
      fontSize: 11,
      color: colors.muted,
    },
  });
}
