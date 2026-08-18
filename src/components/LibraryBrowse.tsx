import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { ColorScheme, fonts, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useWorkoutStore } from "../store/workoutStore";
import {
  ensureRemoteCatalogue,
  getMergedCatalogue,
} from "../utils/exerciseCatalogue";
import type { ExerciseInfo } from "../data/exerciseCatalogue";
import {
  EXERCISE_CATEGORIES,
  ExerciseCategory,
} from "../data/exerciseTypes";
import ExerciseInfoSheet from "./ExerciseInfoSheet";
import BottomSheet from "./BottomSheet";

const COPPER = "#C1653F";
const PAGE_SIZE = 100;

type ListItem =
  | { type: "letter"; letter: string }
  | { type: "exercise"; exercise: ExerciseInfo };

function buildFilteredSorted(
  catalogue: ExerciseInfo[],
  focusFilter: ExerciseCategory | null,
  search: string,
): ExerciseInfo[] {
  let result = catalogue;
  if (focusFilter) {
    result = result.filter((e) => e.category === focusFilter);
  }
  const query = search.trim().toLowerCase();
  if (query) {
    result = result.filter((e) => e.name.toLowerCase().includes(query));
  }
  return result.sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
}

function buildPagedList(sorted: ExerciseInfo[], limit: number): ListItem[] {
  const sliced = sorted.slice(0, limit);
  const items: ListItem[] = [];
  let currentLetter = "";
  for (const exercise of sliced) {
    const first = exercise.name.trim().charAt(0).toUpperCase();
    const letter = /^[A-Z]$/.test(first) ? first : "#";
    if (letter !== currentLetter) {
      currentLetter = letter;
      items.push({ type: "letter", letter });
    }
    items.push({ type: "exercise", exercise });
  }
  return items;
}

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
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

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

  // Reset pagination when search/filter changes
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search, focusFilter]);

  const catalogue = useMemo(
    () => getMergedCatalogue(),
    [customExercises, catalogueRevision],
  );

  const sorted = useMemo(
    () => buildFilteredSorted(catalogue, focusFilter, search),
    [catalogue, focusFilter, search],
  );

  const listData = useMemo(
    () => buildPagedList(sorted, visibleCount),
    [sorted, visibleCount],
  );

  const hasMore = visibleCount < sorted.length;

  const savedSet = useMemo(
    () => new Set(libraryExercises.map((item) => item.name)),
    [libraryExercises],
  );

  const toggleSaved = useCallback(
    (name: string) => {
      if (savedSet.has(name)) {
        void removeFromLibrary(name);
      } else {
        void addToLibrary(name);
      }
    },
    [savedSet, addToLibrary, removeFromLibrary],
  );

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
      const distanceFromBottom =
        contentSize.height - layoutMeasurement.height - contentOffset.y;
      if (distanceFromBottom < 400 && hasMore) {
        setVisibleCount((prev) => prev + PAGE_SIZE);
      }
    },
    [hasMore],
  );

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
          <CatalogueSkeletonLoader colors={colors} />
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
        onScroll={handleScroll}
        scrollEventThrottle={200}
        testID="library-browse-scroll"
      >
        {listData.length === 0 && catalogueStatus !== "loading" ? (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>NO MATCHES</Text>
            <Text style={s.emptySub}>Try a different search</Text>
          </View>
        ) : (
          listData.map((item, i) => {
            if (item.type === "letter") {
              return (
                <Text key={`hdr-${item.letter}-${i}`} style={s.letter}>
                  {item.letter}
                </Text>
              );
            }
            const { exercise } = item;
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
          })
        )}
        {hasMore && (
          <Text style={s.loadingMore}>
            Showing {Math.min(visibleCount, sorted.length)} of {sorted.length}
          </Text>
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

function SkeletonBar({
  width,
  height,
  opacity,
  style,
}: {
  width: number | string;
  height: number;
  opacity: Animated.Value;
  style?: object;
}) {
  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: height / 2,
          backgroundColor: "rgba(128,128,128,0.15)",
          opacity,
        },
        style,
      ]}
    />
  );
}

function CatalogueSkeletonLoader({ colors }: { colors: ColorScheme }) {
  const pulse = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [pulse]);

  const rows = [0.92, 0.78, 0.85, 0.7, 0.88, 0.6];

  return (
    <View style={skeletonStyles.container} testID="library-catalogue-loading">
      <View style={skeletonStyles.header}>
        <SkeletonBar width={20} height={24} opacity={pulse} />
      </View>
      {rows.map((widthFraction, i) => (
        <View
          key={i}
          style={[
            skeletonStyles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={skeletonStyles.cardBody}>
            <SkeletonBar
              width={`${widthFraction * 100}%`}
              height={14}
              opacity={pulse}
            />
            <SkeletonBar
              width={`${widthFraction * 55}%`}
              height={10}
              opacity={pulse}
              style={{ marginTop: 6 }}
            />
          </View>
          <SkeletonBar width={36} height={36} opacity={pulse} />
        </View>
      ))}
      <Animated.Text
        style={[
          skeletonStyles.hint,
          { color: colors.muted, opacity: pulse },
        ]}
      >
        Loading 1,300+ exercises…
      </Animated.Text>
    </View>
  );
}

const skeletonStyles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.screenPadding,
    paddingTop: 8,
    gap: 8,
  },
  header: {
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  cardBody: {
    flex: 1,
    gap: 0,
  },
  hint: {
    textAlign: "center",
    fontFamily: fonts.body,
    fontSize: 12,
    marginTop: 8,
  },
});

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
      gap: 8,
    },
    letter: {
      fontFamily: fonts.display,
      fontSize: 28,
      color: colors.amber,
      letterSpacing: 1,
      lineHeight: 30,
      paddingHorizontal: 2,
      marginTop: 10,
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
    loadingMore: {
      textAlign: "center",
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.muted,
      paddingVertical: 16,
    },
  });
}
