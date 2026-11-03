import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from "react-native";
import { useEffect, useMemo, useState } from "react";
import { fonts, ColorScheme } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { findExercise, formatRepLabel } from "../utils/exerciseCatalogue";
import {
  EXERCISE_MEDIA_ATTRIBUTION,
  SHOW_EXERCISE_MEDIA,
} from "../constants/exerciseMedia";
import BottomSheet from "./BottomSheet";

type Props = {
  exerciseName: string | null;
  onClose: () => void;
  onEditCustom?: (name: string) => void;
};

export default function ExerciseInfoSheet({
  exerciseName,
  onClose,
  onEditCustom,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  const exercise = findExercise(exerciseName);

  if (!exerciseName || !exercise) return null;

  if (exercise.isCustom) {
    const notes = exercise.steps.filter((step) => step.trim()).join("\n\n");
    return (
      <BottomSheet visible onClose={onClose} fitContent>
        <View style={s.header}>
          <View style={s.headerLeft}>
            <Text style={s.title}>{exercise.name}</Text>
            <View style={s.tagRow}>
              {exercise.equipment ? (
                <View style={s.tag} testID="exercise-meta-equipment">
                  <Text style={s.tagText}>{exercise.equipment}</Text>
                </View>
              ) : null}
              <View style={s.tag}>
                <Text style={s.tagText}>{exercise.category}</Text>
              </View>
              <View style={s.tag}>
                <Text style={s.tagText}>{formatRepLabel(exercise.repLabel)}</Text>
              </View>
              <View style={s.tag}>
                <Text style={s.tagText}>Custom</Text>
              </View>
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={s.closeBtn}>
            <Text style={s.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>
        {notes ? (
          <View style={s.card} testID="exercise-info-notes">
            <Text style={s.customTitle}>NOTES</Text>
            <Text style={s.customText}>{notes}</Text>
          </View>
        ) : (
          <View style={s.customCard}>
            <Text style={s.customTitle}>YOUR CUSTOM EXERCISE</Text>
            <Text style={s.customText}>
              No notes yet. Edit to add equipment details or a description.
            </Text>
          </View>
        )}
        {onEditCustom ? (
          <TouchableOpacity
            style={s.editBtn}
            onPress={() => onEditCustom(exercise.name)}
            testID="exercise-info-edit"
          >
            <Text style={s.editBtnText}>EDIT EXERCISE</Text>
          </TouchableOpacity>
        ) : null}
      </BottomSheet>
    );
  }

  return (
    <BottomSheet visible onClose={onClose}>
      <View style={s.header}>
        <View style={s.headerLeft}>
          <Text style={s.title}>{exercise.name}</Text>
          <View style={s.tagRow}>
            <View style={s.tag} testID="exercise-meta-equipment">
              <Text style={s.tagText}>{exercise.equipment}</Text>
            </View>
          </View>
        </View>
        <TouchableOpacity onPress={onClose} style={s.closeBtn}>
          <Text style={s.closeBtnText}>✕</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={s.scroll}>
        <ExerciseMedia
          gifUrl={exercise.gifUrl}
          imageUrl={exercise.imageUrl}
          attribution={exercise.attribution}
          styles={s}
        />

        {exercise.muscles.length > 0 ? (
          <>
            <Text style={s.sectionLabel}>MUSCLES TARGETED</Text>
            <View style={s.muscleRow}>
              {exercise.muscles.map((m, i) => (
                <View key={i} style={s.musclePill} testID={`exercise-muscle-${m}`}>
                  <Text style={s.musclePillText}>{m}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        {exercise.steps.length > 0 ? (
          <>
            <Text style={s.sectionLabel}>HOW TO PERFORM</Text>
            <View style={s.card}>
              {exercise.steps.map((step, i) => (
                <View key={i} style={s.stepRow}>
                  <View style={s.stepNum}>
                    <Text style={s.stepNumText}>{i + 1}</Text>
                  </View>
                  <Text style={s.stepText}>{step}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        {exercise.tips.length > 0 ? (
          <>
            <Text style={s.sectionLabel}>TIPS</Text>
            <View style={s.card}>
              {exercise.tips.map((tip, i) => (
                <View key={i} style={s.bulletRow}>
                  <Text style={s.bullet}>→</Text>
                  <Text style={s.bulletText}>{tip}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        {exercise.mistakes.length > 0 ? (
          <>
            <Text style={s.sectionLabel}>COMMON MISTAKES</Text>
            <View style={s.card}>
              {exercise.mistakes.map((mistake, i) => (
                <View key={i} style={s.bulletRow}>
                  <Text style={s.bulletDanger}>✕</Text>
                  <Text style={s.bulletText}>{mistake}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        <View style={s.bottomPad} />
      </ScrollView>
    </BottomSheet>
  );
}

function ExerciseMedia({
  gifUrl,
  imageUrl,
  attribution,
  styles: s,
}: {
  gifUrl?: string;
  imageUrl?: string;
  attribution?: string;
  styles: ReturnType<typeof createStyles>;
}) {
  const preferred = gifUrl ?? imageUrl;
  const [uri, setUri] = useState(preferred);

  useEffect(() => {
    setUri(preferred);
  }, [preferred]);

  if (!SHOW_EXERCISE_MEDIA || !preferred || !uri) {
    return null;
  }

  return (
    <View testID="exercise-media">
      <View style={s.mediaFrame}>
        <Image
          source={{ uri }}
          style={s.media}
          resizeMode="contain"
          testID="exercise-media-image"
          onError={() => {
            if (gifUrl && imageUrl && uri === gifUrl) {
              setUri(imageUrl);
            }
          }}
        />
      </View>
      <Text style={s.attribution} testID="exercise-media-attribution">
        {attribution || EXERCISE_MEDIA_ATTRIBUTION}
      </Text>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 16,
    },
    headerLeft: {
      flex: 1,
      marginRight: 12,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 24,
      color: colors.text,
      letterSpacing: 1,
      marginBottom: 8,
    },
    tagRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
    },
    tag: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    tagText: {
      fontFamily: fonts.body,
      fontSize: 11,
      color: colors.muted,
    },
    closeBtn: {
      padding: 4,
    },
    closeBtnText: {
      color: colors.muted,
      fontSize: 18,
    },
    scroll: {
      flexGrow: 0,
    },
    mediaFrame: {
      backgroundColor: "#FFFFFF",
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      overflow: "hidden",
      alignItems: "center",
      justifyContent: "center",
      minHeight: 220,
      paddingVertical: 16,
    },
    media: {
      width: 220,
      height: 220,
    },
    attribution: {
      marginTop: 8,
      fontFamily: fonts.body,
      fontSize: 11,
      color: colors.muted,
      textAlign: "center",
    },
    sectionLabel: {
      fontFamily: fonts.body,
      fontSize: 10,
      color: colors.muted,
      letterSpacing: 2,
      marginBottom: 8,
      marginTop: 16,
    },
    muscleRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
    },
    musclePill: {
      backgroundColor: colors.amber + "22",
      borderWidth: 1,
      borderColor: colors.amber + "44",
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 5,
    },
    musclePillText: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.amber,
    },
    card: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 14,
      gap: 12,
    },
    stepRow: {
      flexDirection: "row",
      gap: 12,
      alignItems: "flex-start",
    },
    stepNum: {
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: colors.amber,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
      marginTop: 1,
    },
    stepNumText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      color: colors.background,
    },
    stepText: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.text,
      flex: 1,
      lineHeight: 20,
    },
    bulletRow: {
      flexDirection: "row",
      gap: 10,
      alignItems: "flex-start",
    },
    bullet: {
      fontFamily: fonts.mono,
      fontSize: 12,
      color: colors.amber,
      marginTop: 2,
    },
    bulletDanger: {
      fontFamily: fonts.mono,
      fontSize: 12,
      color: "#ef4444",
      marginTop: 2,
    },
    bulletText: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.text,
      flex: 1,
      lineHeight: 20,
    },
    bottomPad: {
      height: 20,
    },
    customCard: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 16,
      marginTop: 8,
    },
    customTitle: {
      fontFamily: fonts.display,
      fontSize: 16,
      color: colors.amber,
      letterSpacing: 1,
      marginBottom: 8,
    },
    customText: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
      lineHeight: 20,
    },
    editBtn: {
      marginTop: 16,
      borderWidth: 1.5,
      borderColor: colors.amber,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: "center",
    },
    editBtnText: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      letterSpacing: 0.8,
      color: colors.amber,
    },
  });
}
