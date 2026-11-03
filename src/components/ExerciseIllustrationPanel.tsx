import { View, StyleSheet, Image } from "react-native";
import { useEffect, useMemo, useState } from "react";
import { ColorScheme } from "../constants/theme";
import { SHOW_EXERCISE_MEDIA } from "../constants/exerciseMedia";
import { useTheme } from "../context/ThemeContext";
import { findExercise } from "../utils/exerciseCatalogue";
import ExerciseMediaPlaceholder from "./ExerciseMediaPlaceholder";

type Props = {
  exerciseName: string;
};

export default function ExerciseIllustrationPanel({ exerciseName }: Props) {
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

  const showMedia = SHOW_EXERCISE_MEDIA && Boolean(uri) && !failed;

  if (!showMedia || !uri) {
    return (
      <View style={s.placeholderWrap} testID="exercise-illustration">
        <ExerciseMediaPlaceholder height={160} />
      </View>
    );
  }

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

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    placeholderWrap: {
      marginTop: 12,
      marginBottom: 14,
    },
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
    mediaFrame: {
      width: "100%",
      height: 180,
      backgroundColor: "#FFFFFF",
      borderRadius: 10,
      overflow: "hidden",
    },
    media: {
      width: "100%",
      height: 180,
    },
  });
}
