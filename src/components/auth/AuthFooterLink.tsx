import { useMemo } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { fonts, ColorScheme } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";

type Props = {
  prompt: string;
  actionLabel: string;
  onPress: () => void;
  testID?: string;
};

export default function AuthFooterLink({
  prompt,
  actionLabel,
  onPress,
  testID,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.row}>
      <Text style={s.prompt}>{prompt} </Text>
      <TouchableOpacity
        onPress={onPress}
        testID={testID}
        accessibilityRole="link"
        accessibilityLabel={actionLabel}
      >
        <Text style={s.action}>{actionLabel}</Text>
      </TouchableOpacity>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "center",
      alignItems: "center",
    },
    prompt: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.subtext,
    },
    action: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.amber,
    },
  });
}
