import { View, Text, StyleSheet } from "react-native";
import { useMemo } from "react";
import { fonts, ColorScheme } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import {
  getIllustrationKeyForExercise,
  ILLUSTRATION_LABELS,
  ExerciseIllustrationKey,
} from "../constants/exerciseIllustrations";
import { ExerciseIllustrationArt } from "./illustrations/ExerciseIllustrationArt";

type Props = {
  exerciseName: string;
  /** Optional override for future backend illustration keys */
  illustrationKey?: ExerciseIllustrationKey | null;
};

export default function ExerciseIllustrationPanel({
  exerciseName,
  illustrationKey: overrideKey,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const key = getIllustrationKeyForExercise(exerciseName, overrideKey);
  const label = ILLUSTRATION_LABELS[key];

  return (
    <View style={s.panel} testID="exercise-illustration">
      <Text style={s.label}>{label}</Text>
      <View style={s.artWrap}>
        <ExerciseIllustrationArt
          illustrationKey={key}
          width={key === "active_recovery" ? 180 : 140}
          height={key === "active_recovery" ? 108 : 150}
        />
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    panel: {
      marginTop: 12,
      marginBottom: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.amberDim,
      backgroundColor: colors.activeBanner,
      paddingVertical: 14,
      paddingHorizontal: 12,
      alignItems: "center",
      overflow: "hidden",
    },
    label: {
      fontFamily: fonts.bodySemi,
      fontSize: 9,
      letterSpacing: 1.6,
      color: colors.amber,
      marginBottom: 8,
    },
    artWrap: {
      alignItems: "center",
      justifyContent: "center",
    },
  });
}
