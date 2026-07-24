import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { ColorScheme, fonts, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useWorkoutStore } from "../store/workoutStore";
import {
  getMergedCatalogue,
  groupExercisesAlphabetically,
} from "../utils/exerciseCatalogue";
import type { ExerciseInfo } from "../data/exerciseCatalogue";

const COPPER = "#C1653F";

export default function LibraryBrowse() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const libraryExercises = useWorkoutStore((state) => state.libraryExercises);
  const addToLibrary = useWorkoutStore((state) => state.addToLibrary);
  const removeFromLibrary = useWorkoutStore((state) => state.removeFromLibrary);
  const customExercises = useWorkoutStore((state) => state.customExercises);
  const [search, setSearch] = useState("");

  // Re-read when customs change so newly added customs appear in browse.
  void customExercises;

  const catalogue = useMemo(() => getMergedCatalogue(), [customExercises]);
  const groups = useMemo(
    () => groupExercisesAlphabetically(catalogue, search),
    [catalogue, search],
  );
  const savedSet = useMemo(
    () => new Set(libraryExercises),
    [libraryExercises],
  );

  const showInfo = (exercise: ExerciseInfo) => {
    const muscles = exercise.muscles.length
      ? `Muscles: ${exercise.muscles.join(", ")}`
      : null;
    const equipment = exercise.equipment
      ? `Equipment: ${exercise.equipment}`
      : null;
    const tip = exercise.tips[0] ? `Tip: ${exercise.tips[0]}` : null;
    const body = [muscles, equipment, tip].filter(Boolean).join("\n\n");
    Alert.alert(exercise.name, body || exercise.category);
  };

  const toggleSaved = (name: string) => {
    if (savedSet.has(name)) removeFromLibrary(name);
    else addToLibrary(name);
  };

  return (
    <View style={s.wrap} testID="library-browse">
      <View style={s.searchBox}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          style={s.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search exercises..."
          placeholderTextColor={colors.muted}
          autoCorrect={false}
          autoCapitalize="none"
          clearButtonMode="while-editing"
          testID="library-search"
        />
      </View>

      {groups.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyTitle}>NO MATCHES</Text>
          <Text style={s.emptySub}>Try a different search</Text>
        </View>
      ) : (
        groups.map((group) => (
          <View key={group.letter} style={s.section}>
            <Text style={s.letter}>{group.letter}</Text>
            <View style={s.sectionList}>
              {group.exercises.map((exercise) => {
                const saved = savedSet.has(exercise.name);
                return (
                  <View
                    key={exercise.name}
                    style={s.card}
                    testID={`library-row-${exercise.name}`}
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
                        onPress={() => showInfo(exercise)}
                        hitSlop={8}
                        accessibilityLabel={`About ${exercise.name}`}
                        testID={`library-info-${exercise.name}`}
                      >
                        <Ionicons
                          name="information-circle-outline"
                          size={22}
                          color={colors.muted}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={s.iconBtn}
                        onPress={() => toggleSaved(exercise.name)}
                        hitSlop={8}
                        accessibilityLabel={
                          saved
                            ? `Remove ${exercise.name} from saved`
                            : `Save ${exercise.name}`
                        }
                        testID={`library-bookmark-${exercise.name}`}
                      >
                        <Ionicons
                          name={saved ? "bookmark" : "bookmark-outline"}
                          size={20}
                          color={saved ? COPPER : colors.muted}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ))
      )}
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    wrap: {
      gap: 18,
    },
    searchBox: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: colors.surface,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    searchInput: {
      flex: 1,
      fontFamily: fonts.body,
      fontSize: 15,
      color: colors.text,
      padding: 0,
    },
    section: {
      gap: 10,
    },
    letter: {
      fontFamily: fonts.display,
      fontSize: 28,
      color: colors.amber,
      letterSpacing: 1,
      lineHeight: 30,
      paddingHorizontal: 2,
    },
    sectionList: {
      gap: 8,
    },
    card: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingVertical: 14,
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
      alignItems: "center",
      paddingVertical: 40,
      paddingHorizontal: spacing.screenPadding,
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
    },
  });
}
