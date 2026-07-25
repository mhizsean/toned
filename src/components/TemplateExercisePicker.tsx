import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
} from "react-native";
import { useEffect, useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { ColorScheme, fonts, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import BottomSheet from "./BottomSheet";
import { ExerciseCategory } from "../data/exerciseTypes";
import { ExerciseInfo } from "../data/exerciseCatalogue";
import {
  findExercise,
  getMergedCatalogue,
  resolveExerciseName,
} from "../utils/exerciseCatalogue";

const MUSCLE_FILTERS = [
  "All",
  "Glutes",
  "Legs",
  "Back",
  "Core",
  "Chest",
  "Shoulders",
  "Arms",
] as const;

type MuscleFilter = (typeof MUSCLE_FILTERS)[number];

type Props = {
  visible: boolean;
  onClose: () => void;
  onAddSelected: (names: string[]) => void;
  addedExercises: string[];
  /** When set, only show these exercises (e.g. user's library). */
  exercisePool?: string[];
  /**
   * When set (and not Full Body), filter chips use these focus categories
   * instead of muscle groups. Full Body / omitted → muscle filters + all.
   */
  categoryFilters?: ExerciseCategory[];
};

function matchesMuscleFilter(
  exercise: ExerciseInfo,
  filter: MuscleFilter,
): boolean {
  if (filter === "All") return true;

  const muscles = exercise.muscles.map((muscle) => muscle.toLowerCase());

  if (filter === "Legs") {
    return muscles.some((muscle) =>
      ["quads", "hamstrings", "inner thighs", "calves", "adductors"].includes(
        muscle,
      ),
    );
  }

  if (filter === "Back") {
    return muscles.some(
      (muscle) =>
        muscle.includes("back") || muscle === "lats" || muscle === "traps",
    );
  }

  if (filter === "Arms") {
    return muscles.some((muscle) =>
      ["biceps", "triceps", "forearms", "arms"].includes(muscle),
    );
  }

  return muscles.some((muscle) => muscle.includes(filter.toLowerCase()));
}

function formatMuscles(muscles: string[]): string {
  if (muscles.length === 0) return "General";
  return muscles.join(", ");
}

function resolveFocusCategoryFilters(
  categoryFilters?: ExerciseCategory[],
): ExerciseCategory[] | null {
  if (!categoryFilters || categoryFilters.length === 0) return null;
  if (categoryFilters.includes("Full Body")) return null;
  return categoryFilters;
}

export default function TemplateExercisePicker({
  visible,
  onClose,
  onAddSelected,
  addedExercises,
  exercisePool,
  categoryFilters,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>("All");
  const [selected, setSelected] = useState<string[]>([]);
  const focusCategories = useMemo(
    () => resolveFocusCategoryFilters(categoryFilters),
    [categoryFilters],
  );
  const focusCategoriesKey = focusCategories?.join("|") ?? "";

  useEffect(() => {
    if (!visible) {
      setSearch("");
      setFilter("All");
      setSelected([]);
    }
  }, [visible]);

  useEffect(() => {
    setFilter("All");
  }, [focusCategoriesKey]);

  const addedSet = useMemo(
    () => new Set(addedExercises.map((name) => resolveExerciseName(name))),
    [addedExercises],
  );

  const sourceExercises = useMemo(() => {
    if (exercisePool != null) {
      return exercisePool
        .map((name) => findExercise(name))
        .filter((exercise): exercise is ExerciseInfo => Boolean(exercise));
    }
    return getMergedCatalogue();
  }, [exercisePool]);

  const exercises = useMemo(() => {
    const query = search.trim().toLowerCase();

    return sourceExercises
      .filter((exercise) => !addedSet.has(resolveExerciseName(exercise.name)))
      .filter((exercise) => {
        if (focusCategories) {
          if (filter === "All") {
            return focusCategories.includes(exercise.category);
          }
          return exercise.category === filter;
        }
        return matchesMuscleFilter(exercise, filter as MuscleFilter);
      })
      .filter((exercise) => {
        if (!query) return true;
        const haystack =
          `${exercise.name} ${exercise.muscles.join(" ")}`.toLowerCase();
        return haystack.includes(query);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [sourceExercises, addedSet, filter, search, focusCategories]);

  const visibleFilters = useMemo(() => {
    if (focusCategories) {
      return [
        "All",
        ...focusCategories.filter((category) =>
          sourceExercises.some((exercise) => exercise.category === category),
        ),
      ];
    }

    return MUSCLE_FILTERS.filter((item) => {
      if (item === "All") return true;
      return sourceExercises.some((exercise) =>
        matchesMuscleFilter(exercise, item),
      );
    });
  }, [focusCategories, sourceExercises]);

  const toggle = (name: string) => {
    setSelected((current) =>
      current.includes(name)
        ? current.filter((item) => item !== name)
        : [...current, name],
    );
  };

  const handleAdd = () => {
    if (selected.length === 0) return;
    onAddSelected(selected);
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeight="88%">
      <View style={s.body} testID="template-exercise-picker">
        <View style={s.header}>
          <Text style={s.title}>Add Exercise</Text>
          <TouchableOpacity
            style={s.closeBtn}
            onPress={onClose}
            testID="template-exercise-picker-close"
          >
            <Ionicons name="close" size={18} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={s.searchWrap}>
          <Ionicons name="search" size={16} color={colors.muted} />
          <TextInput
            style={s.search}
            placeholder="Search exercises..."
            placeholderTextColor={colors.muted}
            value={search}
            onChangeText={setSearch}
            testID="template-exercise-picker-search"
          />
        </View>

        <FlatList
          horizontal
          data={visibleFilters}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.filters}
          style={s.filtersScroll}
          renderItem={({ item }) => {
            const active = filter === item;
            return (
              <TouchableOpacity
                style={[s.chip, active && s.chipActive]}
                onPress={() => setFilter(item)}
                testID={`template-exercise-filter-${item.toLowerCase()}`}
              >
                <Text style={[s.chipText, active && s.chipTextActive]}>
                  {item}
                </Text>
              </TouchableOpacity>
            );
          }}
        />

        <FlatList
          data={exercises}
          keyExtractor={(item) => item.name}
          style={s.list}
          contentContainerStyle={s.listContent}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View style={s.empty}>
              <Text style={s.emptyText}>
                {exercisePool?.length === 0
                  ? "No exercises in your library yet. Add some in Plan → Library."
                  : "No exercises match your search."}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isSelected = selected.includes(item.name);
            return (
              <TouchableOpacity
                style={[s.card, isSelected && s.cardSelected]}
                onPress={() => toggle(item.name)}
                activeOpacity={0.85}
                testID={`template-exercise-option-${item.name}`}
              >
                <View
                  style={[s.checkbox, isSelected && s.checkboxSelected]}
                >
                  {isSelected ? (
                    <Ionicons name="checkmark" size={14} color="#0A0A0A" />
                  ) : null}
                </View>
                <View style={s.copy}>
                  <Text style={s.exerciseName}>{item.name}</Text>
                  <Text style={s.muscles}>{formatMuscles(item.muscles)}</Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />

        <TouchableOpacity
          style={[s.addBtn, selected.length === 0 && s.addBtnDisabled]}
          onPress={handleAdd}
          disabled={selected.length === 0}
          testID="template-exercise-picker-add"
        >
          <Text style={s.addBtnText}>
            {`Add Selected (${selected.length})`}
          </Text>
        </TouchableOpacity>
      </View>
    </BottomSheet>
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
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 14,
    },
    title: {
      fontFamily: fonts.bodySemi,
      fontSize: 20,
      color: colors.text,
    },
    closeBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    searchWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.lg,
      paddingHorizontal: 12,
      marginBottom: 12,
    },
    search: {
      flex: 1,
      paddingVertical: 12,
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.text,
    },
    filtersScroll: {
      flexGrow: 0,
      marginBottom: 12,
    },
    filters: {
      gap: 8,
      paddingRight: 4,
    },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipActive: {
      backgroundColor: colors.amber,
      borderColor: colors.amber,
    },
    chipText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 13,
      color: colors.text,
    },
    chipTextActive: {
      color: "#0A0A0A",
    },
    list: {
      flex: 1,
      minHeight: 0,
    },
    listContent: {
      gap: 10,
      paddingBottom: 12,
    },
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: colors.background,
      borderRadius: radius.lg,
      borderWidth: 1.5,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 12,
    },
    cardSelected: {
      borderColor: colors.amber,
    },
    checkbox: {
      width: 22,
      height: 22,
      borderRadius: 6,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: "transparent",
      alignItems: "center",
      justifyContent: "center",
    },
    checkboxSelected: {
      backgroundColor: colors.amber,
      borderColor: colors.amber,
    },
    copy: {
      flex: 1,
    },
    exerciseName: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: colors.text,
    },
    muscles: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.subtext,
      marginTop: 3,
    },
    empty: {
      paddingVertical: 40,
      paddingHorizontal: spacing.screenPadding,
      alignItems: "center",
    },
    emptyText: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
      textAlign: "center",
      lineHeight: 20,
    },
    addBtn: {
      backgroundColor: colors.amber,
      borderRadius: radius.lg,
      paddingVertical: 16,
      alignItems: "center",
      marginTop: 4,
    },
    addBtnDisabled: {
      opacity: 0.45,
    },
    addBtnText: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: "#0A0A0A",
    },
  });
}
