import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
} from "react-native";
import { useEffect, useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { ColorScheme, fonts, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useWorkoutStore } from "../store/workoutStore";
import {
  ensureRemoteCatalogue,
  getMergedCatalogue,
  groupExercisesAlphabetically,
} from "../utils/exerciseCatalogue";
import {
  EXERCISE_CATEGORIES,
  ExerciseCategory,
} from "../data/exerciseTypes";
import ExerciseInfoSheet from "./ExerciseInfoSheet";
import BottomSheet from "./BottomSheet";

const COPPER = "#C1653F";

type Props = {
  contentPaddingBottom?: number;
};

export default function LibraryBrowse({ contentPaddingBottom = 24 }: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const libraryExercises = useWorkoutStore((state) => state.libraryExercises);
  const addToLibrary = useWorkoutStore((state) => state.addToLibrary);
  const removeFromLibrary = useWorkoutStore((state) => state.removeFromLibrary);
  const customExercises = useWorkoutStore((state) => state.customExercises);
  const [search, setSearch] = useState("");
  const [focusFilter, setFocusFilter] = useState<ExerciseCategory | null>(null);
  const [showFilter, setShowFilter] = useState(false);
  const [infoName, setInfoName] = useState<string | null>(null);
  const [catalogueRevision, setCatalogueRevision] = useState(0);
  const [catalogueStatus, setCatalogueStatus] = useState<
    "loading" | "ready" | "fallback"
  >("loading");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const loaded = await ensureRemoteCatalogue();
      if (cancelled) return;
      setCatalogueRevision((value) => value + 1);
      setCatalogueStatus(loaded ? "ready" : "fallback");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const catalogue = useMemo(
    () => getMergedCatalogue(),
    [customExercises, catalogueRevision],
  );
  const visibleCatalogue = useMemo(() => {
    if (!focusFilter) return catalogue;
    return catalogue.filter((exercise) => exercise.category === focusFilter);
  }, [catalogue, focusFilter]);
  const groups = useMemo(
    () => groupExercisesAlphabetically(visibleCatalogue, search),
    [visibleCatalogue, search],
  );
  const savedSet = useMemo(
    () => new Set(libraryExercises.map((item) => item.name)),
    [libraryExercises],
  );

  const toggleSaved = (name: string) => {
    if (savedSet.has(name)) {
      void removeFromLibrary(name);
      return;
    }
    void addToLibrary(name);
  };

  return (
    <View style={s.root} testID="library-browse">
      <View style={s.searchWrap}>
        <View style={s.searchRow}>
          <View style={s.searchBox}>
            <Ionicons
              name="search"
              size={18}
              color={colors.muted}
              pointerEvents="none"
            />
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
          <Pressable
            style={({ pressed }) => [
              s.filterBtn,
              focusFilter ? s.filterBtnActive : null,
              pressed && s.iconBtnPressed,
            ]}
            onPress={() => setShowFilter(true)}
            accessibilityRole="button"
            accessibilityLabel={
              focusFilter ? `Filter by ${focusFilter}` : "Filter by"
            }
            testID="library-filter"
          >
            <Ionicons
              name="options-outline"
              size={18}
              color={focusFilter ? "#FFFFFF" : colors.text}
              pointerEvents="none"
            />
            <Text
              style={[s.filterBtnLabel, focusFilter && s.filterBtnLabelActive]}
              numberOfLines={1}
            >
              {focusFilter ?? "Filter"}
            </Text>
          </Pressable>
        </View>
        {catalogueStatus === "loading" ? (
          <Text style={s.catalogueHint} testID="library-catalogue-loading">
            Loading catalogue…
          </Text>
        ) : catalogueStatus === "fallback" ? (
          <Text style={s.catalogueHint} testID="library-catalogue-fallback">
            Showing offline catalogue
          </Text>
        ) : null}
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={[
          s.scrollContent,
          { paddingBottom: contentPaddingBottom },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        testID="library-browse-scroll"
      >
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
                        <Text style={s.category}>
                          {exercise.bodyPart ?? exercise.category}
                        </Text>
                      </View>
                      <View style={s.actions}>
                        <Pressable
                          style={({ pressed }) => [
                            s.iconBtn,
                            pressed && s.iconBtnPressed,
                          ]}
                          onPress={() => setInfoName(exercise.name)}
                          hitSlop={12}
                          accessibilityRole="button"
                          accessibilityLabel={`About ${exercise.name}`}
                          testID={`library-info-${exercise.name}`}
                        >
                          <Ionicons
                            name="information-circle-outline"
                            size={22}
                            color={colors.muted}
                            pointerEvents="none"
                          />
                        </Pressable>
                        <Pressable
                          style={({ pressed }) => [
                            s.iconBtn,
                            pressed && s.iconBtnPressed,
                          ]}
                          onPress={() => toggleSaved(exercise.name)}
                          hitSlop={12}
                          accessibilityRole="button"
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
                            pointerEvents="none"
                          />
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <ExerciseInfoSheet
        exerciseName={infoName}
        onClose={() => setInfoName(null)}
      />

      <BottomSheet
        visible={showFilter}
        onClose={() => setShowFilter(false)}
        fitContent
      >
        <Text style={s.filterTitle}>FILTER BY</Text>
        <Text style={s.filterSub}>Focus</Text>
        <View style={s.filterOptions}>
          <Pressable
            style={[s.filterChip, !focusFilter && s.filterChipActive]}
            onPress={() => {
              setFocusFilter(null);
              setShowFilter(false);
            }}
            testID="library-filter-all"
          >
            <Text style={[s.filterChipLabel, !focusFilter && s.filterChipLabelActive]}>
              All
            </Text>
          </Pressable>
          {EXERCISE_CATEGORIES.map((category) => {
            const active = focusFilter === category;
            return (
              <Pressable
                key={category}
                style={[s.filterChip, active && s.filterChipActive]}
                onPress={() => {
                  setFocusFilter(category);
                  setShowFilter(false);
                }}
                testID={`library-filter-${category}`}
              >
                <Text
                  style={[s.filterChipLabel, active && s.filterChipLabelActive]}
                >
                  {category}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    root: {
      flex: 1,
    },
    searchWrap: {
      paddingHorizontal: spacing.screenPadding,
      paddingBottom: 12,
    },
    searchRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    searchBox: {
      flex: 1,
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
    filterBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      maxWidth: 140,
      backgroundColor: colors.surface,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 12,
    },
    filterBtnActive: {
      backgroundColor: COPPER,
      borderColor: COPPER,
    },
    filterBtnLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 13,
      color: colors.text,
    },
    filterBtnLabelActive: {
      color: "#FFFFFF",
    },
    filterTitle: {
      fontFamily: fonts.display,
      fontSize: 28,
      color: colors.text,
      letterSpacing: 1,
      marginBottom: 4,
    },
    filterSub: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
      marginBottom: 16,
    },
    filterOptions: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    filterChip: {
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    filterChipActive: {
      backgroundColor: COPPER,
      borderColor: COPPER,
    },
    filterChipLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 13,
      color: colors.text,
    },
    filterChipLabelActive: {
      color: "#FFFFFF",
    },
    catalogueHint: {
      marginTop: 8,
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.muted,
      paddingHorizontal: 4,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: spacing.screenPadding,
      gap: 18,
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
      gap: 2,
    },
    iconBtn: {
      width: 40,
      height: 40,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 20,
    },
    iconBtnPressed: {
      backgroundColor: colors.elevated,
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
