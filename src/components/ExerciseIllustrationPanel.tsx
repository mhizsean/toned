import { View, Text, StyleSheet, Image } from "react-native";
import { useEffect, useMemo, useState } from "react";
import { fonts, ColorScheme } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { findExercise } from "../utils/exerciseCatalogue";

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

  const showMedia = Boolean(uri) && !failed;

  if (!showMedia || !uri) {
    return (
      <View style={s.empty} testID="exercise-illustration">
        <Text style={s.emptyText}>No image/gif</Text>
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
    empty: {
      marginTop: 12,
      marginBottom: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.elevated,
      paddingVertical: 12,
      paddingHorizontal: 12,
      alignItems: "center",
    },
    emptyText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 12,
      letterSpacing: 0.2,
      color: colors.muted,
    },
  });
}
