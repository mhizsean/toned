import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ColorScheme, fonts } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";

const ROWS = 5;

type Props = {
  height?: number;
};

export default function ExerciseMediaPlaceholder({ height = 180 }: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors, height), [colors, height]);

  return (
    <View style={s.frame} testID="exercise-media-frame">
      <View style={s.watermark} pointerEvents="none">
        {Array.from({ length: ROWS }, (_, index) => (
          <Text key={index} style={s.label}>
            COMING SOON
          </Text>
        ))}
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme, height: number) {
  return StyleSheet.create({
    frame: {
      width: "100%",
      height,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      overflow: "hidden",
      alignItems: "center",
      justifyContent: "center",
    },
    watermark: {
      width: 420,
      alignItems: "center",
      gap: 22,
      transform: [{ rotate: "-22deg" }],
    },
    label: {
      fontFamily: fonts.bodyMedium,
      fontSize: 12,
      letterSpacing: 4,
      color: colors.muted,
    },
  });
}
