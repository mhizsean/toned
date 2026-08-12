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
  testID?: string;
};

export default function AuthTextArea({
  label,
  value,
  onChangeText,
  placeholder,
  optional = false,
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
      <TextInput
        style={[s.input, focused && s.inputFocused]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        multiline
        textAlignVertical="top"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        selectionColor={colors.amber}
        accessibilityLabel={label}
        testID={testID ? `${testID}-input` : undefined}
      />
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
    input: {
      minHeight: 110,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      paddingHorizontal: 16,
      paddingTop: 14,
      paddingBottom: 14,
      fontFamily: fonts.body,
      fontSize: 15,
      color: colors.text,
    },
    inputFocused: {
      borderColor: colors.amber,
    },
  });
}
