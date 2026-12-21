import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ColorScheme, fonts } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import AuthPrimaryButton from "../auth/AuthPrimaryButton";

type Props = {
  message: string;
  onRetry: () => void;
  testID?: string;
};

export default function BuddyLoadError({
  message,
  onRetry,
  testID = "buddy-load-error",
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.wrap} testID={testID}>
      <Text style={s.title}>Couldn't load buddy</Text>
      <Text style={s.sub}>{message}</Text>
      <AuthPrimaryButton
        label="Try again"
        onPress={onRetry}
        testID={`${testID}-retry`}
      />
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    wrap: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 28,
    },
    title: {
      fontFamily: fonts.bodySemi,
      fontSize: 26,
      lineHeight: 32,
      color: colors.text,
      textAlign: "center",
      marginBottom: 10,
    },
    sub: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.subtext,
      textAlign: "center",
      marginBottom: 28,
    },
  });
}
