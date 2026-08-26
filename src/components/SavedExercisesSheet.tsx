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
import { confirmDeleteCustomExercise, promptSignIn, SIGN_IN_TO_SAVE_EXERCISE } from "../utils/alerts";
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
  const customExercises = useWorkoutStore((state) => state.customExercises);
  const removeFromLibrary = useWorkoutStore((state) => state.removeFromLibrary);
  const deleteCustomExercise = useWorkoutStore(
    (state) => state.deleteCustomExercise,
  );
  const [infoName, setInfoName] = useState<string | null>(null);
  const [showCustomSheet, setShowCustomSheet] = useState(false);
  const [editName, setEditName] = useState<string | null>(null);

  const saved = useMemo(() => {
    return [...libraryExercises]
      .map((item) => findExercise(item.name))
      .filter((exercise): exercise is NonNullable<typeof exercise> => !!exercise)
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
      );
  }, [libraryExercises, customExercises]);

  const handleClose = () => {
    setShowCustomSheet(false);
    setEditName(null);
    setInfoName(null);
    onClose();
  };

  const openAddCustom = () => {
    if (!promptSignIn(SIGN_IN_TO_SAVE_EXERCISE)) return;
    setInfoName(null);
    setEditName(null);
    setShowCustomSheet(true);
  };

  const openEditCustom = (name: string) => {
    if (!promptSignIn(SIGN_IN_TO_SAVE_EXERCISE)) return;
    setInfoName(null);
    setEditName(name);
    setShowCustomSheet(true);
  };

  const handleRemove = (name: string, isCustom: boolean) => {
    if (isCustom) {
      confirmDeleteCustomExercise(name, () => {
        void deleteCustomExercise(name);
      });
      return;
    }
    void removeFromLibrary(name);
  };

  const overlayOpen = showCustomSheet || Boolean(infoName);

  return (
    <>
      <BottomSheet
        visible={visible && !overlayOpen}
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
                    <Text style={s.category}>
                      {exercise.isCustom
                        ? `${exercise.category} · Custom`
                        : exercise.category}
                    </Text>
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
                    {exercise.isCustom ? (
                      <TouchableOpacity
                        style={s.iconBtn}
                        onPress={() => openEditCustom(exercise.name)}
                        hitSlop={8}
                        accessibilityLabel={`Edit ${exercise.name}`}
                        testID={`saved-edit-${exercise.name}`}
                      >
                        <Ionicons
                          name="create-outline"
                          size={20}
                          color={colors.muted}
                        />
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity
                      style={s.iconBtn}
                      onPress={() =>
                        handleRemove(exercise.name, Boolean(exercise.isCustom))
                      }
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
            onPress={openAddCustom}
            activeOpacity={0.85}
            testID="saved-add-custom"
          >
            <Text style={s.addCustomText}>+ ADD CUSTOM EXERCISE</Text>
          </TouchableOpacity>
        </View>
      </BottomSheet>

      <CustomExerciseSheet
        visible={showCustomSheet}
        editName={editName}
        onClose={() => {
          setShowCustomSheet(false);
          setEditName(null);
        }}
      />

      <ExerciseInfoSheet
        exerciseName={infoName}
        onClose={() => setInfoName(null)}
        onEditCustom={openEditCustom}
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
