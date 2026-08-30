import { forwardRef, useMemo, useState, type ComponentProps } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  TextInputProps,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { fonts, ColorScheme, radius } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";

type IconName = ComponentProps<typeof Ionicons>["name"];

type Props = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  icon?: IconName;
  secureTextEntry?: boolean;
  error?: string;
  optional?: boolean;
  testID?: string;
} & Pick<
  TextInputProps,
  | "keyboardType"
  | "autoCapitalize"
  | "autoComplete"
  | "autoCorrect"
  | "textContentType"
  | "returnKeyType"
  | "onSubmitEditing"
  | "editable"
  | "blurOnSubmit"
  | "maxLength"
>;

const AuthTextField = forwardRef<TextInput, Props>(function AuthTextField(
  {
    label,
    value,
    onChangeText,
    placeholder,
    icon,
    secureTextEntry = false,
    error,
    optional = false,
    testID,
    ...inputProps
  },
  ref,
) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const isSecure = secureTextEntry && !visible;
  const isEditable = inputProps.editable !== false;

  return (
    <View testID={testID}>
      <View style={s.labelRow}>
        <Text style={s.label}>{label}</Text>
        {optional ? <Text style={s.optional}>Optional</Text> : null}
      </View>
      <View
        style={[
          s.field,
          focused && isEditable && s.fieldFocused,
          error ? s.fieldError : null,
          !isEditable && s.fieldDisabled,
        ]}
      >
        {icon ? (
          <Ionicons name={icon} size={18} color={colors.subtext} />
        ) : null}
        <TextInput
          ref={ref}
          style={[s.input, !isEditable && s.inputDisabled]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          secureTextEntry={isSecure}
          onFocus={() => {
            if (!isEditable) return;
            setFocused(true);
          }}
          onBlur={() => setFocused(false)}
          selectionColor={colors.amber}
          testID={testID ? `${testID}-input` : undefined}
          accessibilityLabel={label}
          {...inputProps}
        />
        {secureTextEntry ? (
          <TouchableOpacity
            onPress={() => setVisible((current) => !current)}
            accessibilityLabel={visible ? "Hide password" : "Show password"}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            testID={testID ? `${testID}-toggle` : undefined}
          >
            <Ionicons
              name={visible ? "eye-off-outline" : "eye-outline"}
              size={18}
              color={colors.subtext}
            />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
});

export default AuthTextField;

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
    },
    optional: {
      fontFamily: fonts.body,
      fontSize: 11,
      color: colors.muted,
    },
    field: {
      minHeight: 54,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      paddingHorizontal: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    fieldFocused: {
      borderColor: colors.amber,
    },
    fieldError: {
      borderColor: colors.destructive,
    },
    fieldDisabled: {
      opacity: 0.65,
    },
    input: {
      flex: 1,
      fontFamily: fonts.body,
      fontSize: 15,
      color: colors.text,
      paddingVertical: 14,
    },
    inputDisabled: {
      color: colors.muted,
    },
    error: {
      marginTop: 6,
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.destructive,
    },
  });
}
