import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { ColorScheme, fonts, radius } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useWorkoutStore } from "../store/workoutStore";
import { findExercise } from "../utils/exerciseCatalogue";
import { pluralize } from "../utils/text";
import BottomSheet from "./BottomSheet";
import CustomExerciseSheet from "./CustomExerciseSheet";
import ExerciseInfoSheet from "./ExerciseInfoSheet";

const COPPER = "#C1653F";

type Props = {
  visible: boolean;
  onClose: () => void;
};

export default function SavedExercisesSheet({ visible, onClose }: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const libraryExercises = useWorkoutStore((state) => state.libraryExercises);
  const removeFromLibrary = useWorkoutStore((state) => state.removeFromLibrary);
  const [infoName, setInfoName] = useState<string | null>(null);
  const [showCustomSheet, setShowCustomSheet] = useState(false);

  const saved = useMemo(() => {
    return [...libraryExercises]
      .map((item) => findExercise(item.name))
      .filter((exercise): exercise is NonNullable<typeof exercise> => !!exercise)
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
      );
  }, [libraryExercises]);

  const handleClose = () => {
    setShowCustomSheet(false);
    setInfoName(null);
    onClose();
  };

  return (
    <>
      <BottomSheet
        visible={visible && !showCustomSheet}
        onClose={handleClose}
        maxHeight="88%"
      >
        <View style={s.body} testID="saved-exercises-sheet">
          <View style={s.header}>
            <View style={s.headerCopy}>
              <Text style={s.title}>YOUR SAVED</Text>
              <Text style={s.subtitle}>
                {pluralize(saved.length, "exercise")} saved
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              hitSlop={10}
              testID="saved-exercises-done"
            >
              <Text style={s.done}>DONE</Text>
            </TouchableOpacity>
          </View>

          {saved.length === 0 ? (
            <View style={s.empty}>
              <Text style={s.emptyTitle}>NO SAVED EXERCISES</Text>
              <Text style={s.emptySub}>
                Bookmark exercises from your library, or add a custom one below
              </Text>
            </View>
          ) : (
            <ScrollView
              style={s.list}
              contentContainerStyle={s.listContent}
              showsVerticalScrollIndicator={false}
              testID="saved-exercises-list"
            >
              {saved.map((exercise) => (
                <View
                  key={exercise.name}
                  style={s.row}
                  testID={`saved-row-${exercise.name}`}
                >
                  <View style={s.copy}>
                    <Text style={s.name} numberOfLines={2}>
                      {exercise.name}
                    </Text>
                    <Text style={s.category}>{exercise.category}</Text>
                  </View>
                  <View style={s.actions}>
                    <TouchableOpacity
                      style={s.iconBtn}
                      onPress={() => setInfoName(exercise.name)}
                      hitSlop={8}
                      accessibilityLabel={`About ${exercise.name}`}
                      testID={`saved-info-${exercise.name}`}
                    >
                      <Ionicons
                        name="information-circle-outline"
                        size={22}
                        color={colors.muted}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={s.iconBtn}
                      onPress={() => removeFromLibrary(exercise.name)}
                      hitSlop={8}
                      accessibilityLabel={`Remove ${exercise.name} from saved`}
                      testID={`saved-bookmark-${exercise.name}`}
                    >
                      <Ionicons name="bookmark" size={20} color={COPPER} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}

          <TouchableOpacity
            style={s.addCustomBtn}
            onPress={() => setShowCustomSheet(true)}
            activeOpacity={0.85}
            testID="saved-add-custom"
          >
            <Text style={s.addCustomText}>+ ADD CUSTOM EXERCISE</Text>
          </TouchableOpacity>
        </View>
      </BottomSheet>

      <CustomExerciseSheet
        visible={showCustomSheet}
        onClose={() => setShowCustomSheet(false)}
      />

      <ExerciseInfoSheet
        exerciseName={infoName}
        onClose={() => setInfoName(null)}
      />
    </>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    body: {
      flex: 1,
      minHeight: 0,
    },
    header: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: 12,
      marginBottom: 16,
    },
    headerCopy: {
      flex: 1,
      gap: 4,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 32,
      color: colors.text,
      letterSpacing: 1.5,
      lineHeight: 34,
    },
    subtitle: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.subtext,
    },
    done: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      letterSpacing: 1,
      color: colors.amber,
      marginTop: 6,
    },
    list: {
      flex: 1,
    },
    listContent: {
      paddingBottom: 12,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
      gap: 10,
    },
    copy: {
      flex: 1,
      minWidth: 0,
      gap: 3,
    },
    name: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: colors.text,
    },
    category: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.subtext,
    },
    actions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    iconBtn: {
      width: 36,
      height: 36,
      alignItems: "center",
      justifyContent: "center",
    },
    empty: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 40,
      paddingHorizontal: 20,
    },
    emptyTitle: {
      fontFamily: fonts.display,
      fontSize: 24,
      color: colors.border,
      letterSpacing: 2,
      marginBottom: 8,
    },
    emptySub: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
      textAlign: "center",
      lineHeight: 20,
    },
    addCustomBtn: {
      marginTop: 12,
      borderWidth: 1.5,
      borderColor: colors.amber,
      borderRadius: radius.lg,
      paddingVertical: 15,
      alignItems: "center",
    },
    addCustomText: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      letterSpacing: 0.8,
      color: colors.amber,
    },
  });
}
