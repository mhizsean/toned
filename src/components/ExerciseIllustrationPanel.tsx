import { View, Text, StyleSheet, Image } from "react-native";
import { useEffect, useMemo, useState } from "react";
import { fonts, ColorScheme } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import {
  getIllustrationKeyForExercise,
  ILLUSTRATION_LABELS,
  ExerciseIllustrationKey,
} from "../constants/exerciseIllustrations";
import { ExerciseIllustrationArt } from "./illustrations/ExerciseIllustrationArt";
import { findExercise } from "../utils/exerciseCatalogue";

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
  const exercise = findExercise(exerciseName);
  const gifUrl = exercise?.gifUrl;
  const imageUrl = exercise?.imageUrl;
  const preferred = gifUrl ?? imageUrl;
  const [uri, setUri] = useState(preferred);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setUri(preferred);
    setFailed(false);
  }, [preferred]);

  const showMedia = Boolean(uri) && !failed;

  if (showMedia && uri) {
    return (
      <View style={s.panel} testID="exercise-illustration">
        <View style={s.mediaFrame}>
          <Image
            source={{ uri }}
            style={s.media}
            resizeMode="contain"
            testID="exercise-illustration-gif"
            onError={() => {
              if (gifUrl && imageUrl && uri === gifUrl) {
                setUri(imageUrl);
                return;
              }
              setFailed(true);
            }}
          />
        </View>
      </View>
    );
  }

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
    mediaFrame: {
      width: "100%",
      backgroundColor: "#FFFFFF",
      borderRadius: 10,
      overflow: "hidden",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 8,
    },
    media: {
      width: "100%",
      height: 180,
    },
  });
}
