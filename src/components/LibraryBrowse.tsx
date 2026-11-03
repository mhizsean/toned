import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  FlatList,
  ScrollView,
  Dimensions,
  Animated,
  Platform,
  GestureResponderEvent,
  ListRenderItem,
  StyleProp,
  ViewStyle,
  TextStyle,
  RefreshControlProps,
} from "react-native";
import type { ReactElement } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { ColorScheme, fonts, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useWorkoutStore } from "../store/workoutStore";
import {
  ensureRemoteCatalogue,
  findExercise,
  getMergedCatalogue,
  hasRemoteCatalogue,
  subscribeCatalogue,
} from "../utils/exerciseCatalogue";
import type { ExerciseInfo } from "../data/exerciseCatalogue";
import { formatExerciseDisplayName } from "../utils/formatExerciseDisplayName";
import { confirmDeleteCustomExercise, promptSignIn, SIGN_IN_TO_SAVE_EXERCISE } from "../utils/alerts";
import {
  EXERCISE_CATEGORIES,
  ExerciseCategory,
} from "../data/exerciseTypes";
import ExerciseInfoSheet from "./ExerciseInfoSheet";
import CustomExerciseSheet from "./CustomExerciseSheet";
import BottomSheet from "./BottomSheet";

const COPPER = "#C1653F";
const IS_IOS = Platform.OS === "ios";
const ANDROID_PAGE_SIZE = 50;
const LIST_GAP = 8;
const LETTER_HEIGHT = 32;
const CARD_HEIGHT = 72;
const INDEX_BAR_WIDTH = 28;
const INDEX_LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", "#"];
const IS_TEST =
  typeof process !== "undefined" && Boolean(process.env.JEST_WORKER_ID);

type ListItem =
  | { type: "letter"; letter: string }
  | { type: "exercise"; exercise: ExerciseInfo };

/** Library-only. Planning still uses the five EXERCISE_CATEGORIES focuses. */
type LibraryFilter =
  | { type: "focus"; value: ExerciseCategory }
  | { type: "bodyPart"; value: string }
  | { type: "equipment"; value: string }
  | null;

const BODY_PART_ORDER = [
  "chest",
  "back",
  "shoulders",
  "upper arms",
  "lower arms",
  "upper legs",
  "lower legs",
  "waist",
  "neck",
  "cardio",
] as const;

type EquipmentGroup = {
  key: string;
  label: string;
  match: readonly string[];
};

const EQUIPMENT_GROUPS: EquipmentGroup[] = [
  { key: "bodyweight", label: "Bodyweight", match: ["body weight", "bodyweight"] },
  { key: "dumbbell", label: "Dumbbell", match: ["dumbbell"] },
  {
    key: "barbell",
    label: "Barbell",
    match: ["barbell", "ez barbell", "olympic barbell", "trap bar"],
  },
  { key: "cable", label: "Cable", match: ["cable"] },
  {
    key: "machine",
    label: "Machine",
    match: [
      "leverage machine",
      "smith machine",
      "sled machine",
      "skierg machine",
      "elliptical machine",
      "stepmill machine",
      "stationary bike",
      "upper body ergometer",
    ],
  },
  { key: "band", label: "Band", match: ["band", "resistance band"] },
  { key: "kettlebell", label: "Kettlebell", match: ["kettlebell"] },
  {
    key: "stability-ball",
    label: "Stability Ball",
    match: ["stability ball", "bosu ball"],
  },
  { key: "medicine-ball", label: "Medicine Ball", match: ["medicine ball"] },
  { key: "weighted", label: "Weighted", match: ["weighted"] },
  { key: "assisted", label: "Assisted", match: ["assisted"] },
];

const EQUIPMENT_GROUP_BY_RAW = new Map(
  EQUIPMENT_GROUPS.flatMap((group) =>
    group.match.map((raw) => [raw, group.key] as const),
  ),
);

const FILTER_SHEET_MAX_HEIGHT = Math.round(
  Dimensions.get("window").height * 0.65,
);

function collectBodyParts(catalogue: ExerciseInfo[]): string[] {
  const found = new Set<string>();
  for (const exercise of catalogue) {
    const key = (exercise.bodyPart ?? "").trim().toLowerCase();
    if (key) found.add(key);
  }
  const ordered = BODY_PART_ORDER.filter((part) => found.has(part));
  const extras = [...found]
    .filter((part) => !(BODY_PART_ORDER as readonly string[]).includes(part))
    .sort();
  return [...ordered, ...extras];
}

function normalizeEquipment(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

function collectEquipmentFilters(catalogue: ExerciseInfo[]): {
  groups: EquipmentGroup[];
  extras: string[];
} {
  const groupHits = new Set<string>();
  const extras = new Set<string>();
  for (const exercise of catalogue) {
    const key = normalizeEquipment(exercise.equipment ?? "");
    if (!key) continue;
    const groupKey = EQUIPMENT_GROUP_BY_RAW.get(key);
    if (groupKey) groupHits.add(groupKey);
    else extras.add(key);
  }
  return {
    groups: EQUIPMENT_GROUPS.filter((group) => groupHits.has(group.key)),
    extras: [...extras].sort(),
  };
}

function matchesEquipmentFilter(
  exercise: ExerciseInfo,
  value: string,
): boolean {
  const key = normalizeEquipment(exercise.equipment ?? "");
  const group = EQUIPMENT_GROUPS.find((item) => item.key === value);
  if (group) return group.match.includes(key);
  return key === value;
}

function labelForFilter(filter: LibraryFilter): string {
  if (!filter) return "Filter";
  if (filter.type === "focus") return filter.value;
  if (filter.type === "bodyPart") return titleCaseBodyPart(filter.value);
  return (
    EQUIPMENT_GROUPS.find((group) => group.key === filter.value)?.label ??
    titleCaseBodyPart(filter.value)
  );
}

function titleCaseBodyPart(value: string): string {
  return value
    .trim()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function buildFilteredSorted(
  catalogue: ExerciseInfo[],
  filter: LibraryFilter,
  search: string,
): ExerciseInfo[] {
  let result = catalogue;
  if (filter?.type === "focus") {
    result = result.filter((e) => e.category === filter.value);
  } else if (filter?.type === "bodyPart") {
    result = result.filter(
      (e) => (e.bodyPart ?? "").trim().toLowerCase() === filter.value,
    );
  } else if (filter?.type === "equipment") {
    result = result.filter((e) => matchesEquipmentFilter(e, filter.value));
  }
  const query = search.trim().toLowerCase();
  if (query) {
    result = result.filter((e) => e.name.toLowerCase().includes(query));
  }
  return result.sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
}

function letterForName(name: string): string {
  const first = name.trim().charAt(0).toUpperCase();
  return /^[A-Z]$/.test(first) ? first : "#";
}

function nearestLetter(target: string, available: Set<string>): string | null {
  if (available.has(target)) return target;
  const start = INDEX_LETTERS.indexOf(target);
  if (start < 0) return null;
  for (let i = start + 1; i < INDEX_LETTERS.length; i++) {
    if (available.has(INDEX_LETTERS[i])) return INDEX_LETTERS[i];
  }
  for (let i = start - 1; i >= 0; i--) {
    if (available.has(INDEX_LETTERS[i])) return INDEX_LETTERS[i];
  }
  return null;
}

function buildPagedList(sorted: ExerciseInfo[], limit: number): ListItem[] {
  const sliced = sorted.slice(0, limit);
  const items: ListItem[] = [];
  let currentLetter = "";
  for (const exercise of sliced) {
    const letter = letterForName(exercise.name);
    if (letter !== currentLetter) {
      currentLetter = letter;
      items.push({ type: "letter", letter });
    }
    items.push({ type: "exercise", exercise });
  }
  return items;
}

function computeListLayout(items: ListItem[]): {
  offsets: number[];
  letterIndex: Record<string, number>;
} {
  const offsets: number[] = [];
  const letterIndex: Record<string, number> = {};
  let y = 0;
  items.forEach((item, index) => {
    offsets[index] = y;
    if (item.type === "letter") {
      letterIndex[item.letter] = index;
      y += LETTER_HEIGHT + LIST_GAP;
    } else {
      y += CARD_HEIGHT + LIST_GAP;
    }
  });
  return { offsets, letterIndex };
}

function letterAtPageY(
  pageY: number,
  frameY: number,
  frameHeight: number,
  letters: string[],
): string | null {
  if (letters.length === 0 || frameHeight <= 0) return null;
  const index = Math.floor(((pageY - frameY) / frameHeight) * letters.length);
  const clamped = Math.max(0, Math.min(letters.length - 1, index));
  return letters[clamped] ?? null;
}

type Props = {
  contentPaddingBottom?: number;
  refreshControl?: ReactElement<RefreshControlProps>;
};

function AlphabetIndexBar({
  letters,
  onJump,
  barStyle,
  letterStyle,
  letterActiveStyle,
  hudStyle,
  hudTextStyle,
}: {
  letters: string[];
  onJump: (letter: string) => void;
  barStyle: StyleProp<ViewStyle>;
  letterStyle: StyleProp<TextStyle>;
  letterActiveStyle: StyleProp<TextStyle>;
  hudStyle: StyleProp<ViewStyle>;
  hudTextStyle: StyleProp<TextStyle>;
}) {
  const [hudLetter, setHudLetter] = useState<string | null>(null);
  const barRef = useRef<View>(null);
  const frame = useRef({ y: 0, height: 0 });
  const lastLetter = useRef<string | null>(null);

  const captureFrame = () => {
    barRef.current?.measureInWindow((_x, y, _w, h) => {
      frame.current = { y, height: h };
    });
  };

  const jump = (letter: string, showHud: boolean) => {
    if (showHud) {
      if (letter === lastLetter.current) return;
      lastLetter.current = letter;
      setHudLetter(letter);
    } else {
      lastLetter.current = letter;
      setHudLetter(null);
    }
    onJump(letter);
  };

  const selectFromPageY = (pageY: number) => {
    const letter = letterAtPageY(
      pageY,
      frame.current.y,
      frame.current.height,
      letters,
    );
    if (!letter) return;
    jump(letter, true);
  };

  const handleGrant = (event: GestureResponderEvent) => {
    if (frame.current.height <= 0) captureFrame();
    selectFromPageY(event.nativeEvent.pageY);
  };

  const handleEnd = () => {
    lastLetter.current = null;
    setHudLetter(null);
  };

  return (
    <>
      <View
        ref={barRef}
        style={barStyle}
        testID="library-index-bar"
        onLayout={captureFrame}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={handleGrant}
        onResponderMove={(event) => selectFromPageY(event.nativeEvent.pageY)}
        onResponderRelease={handleEnd}
        onResponderTerminate={handleEnd}
      >
        {letters.map((letter) => (
          <Text
            key={letter}
            testID={`library-index-${letter}`}
            onPress={() => jump(letter, false)}
            style={[letterStyle, hudLetter === letter && letterActiveStyle]}
            accessibilityRole="button"
            accessibilityLabel={`Jump to ${letter}`}
          >
            {letter}
          </Text>
        ))}
      </View>
      {hudLetter ? (
        <View style={hudStyle} pointerEvents="none">
          <Text style={hudTextStyle}>{hudLetter}</Text>
        </View>
      ) : null}
    </>
  );
}

export default function LibraryBrowse({
  contentPaddingBottom = 24,
  refreshControl,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const libraryExercises = useWorkoutStore((state) => state.libraryExercises);
  const addToLibrary = useWorkoutStore((state) => state.addToLibrary);
  const removeFromLibrary = useWorkoutStore((state) => state.removeFromLibrary);
  const deleteCustomExercise = useWorkoutStore(
    (state) => state.deleteCustomExercise,
  );
  const customExercises = useWorkoutStore((state) => state.customExercises);
  const [search, setSearch] = useState("");
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>(null);
  const [showFilter, setShowFilter] = useState(false);
  const [infoName, setInfoName] = useState<string | null>(null);
  const [editName, setEditName] = useState<string | null>(null);
  const [catalogueRevision, setCatalogueRevision] = useState(0);
  const [catalogueStatus, setCatalogueStatus] = useState<
    "loading" | "ready" | "fallback"
  >(hasRemoteCatalogue() ? "ready" : "loading");
  const [visibleCount, setVisibleCount] = useState(ANDROID_PAGE_SIZE);
  const [listHeight, setListHeight] = useState(0);
  const listRef = useRef<FlatList<ListItem>>(null);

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

  useEffect(() => {
    return subscribeCatalogue(() => {
      setCatalogueRevision((value) => value + 1);
      if (hasRemoteCatalogue()) setCatalogueStatus("ready");
    });
  }, []);

  // Reset Android pagination when search/filter changes
  useEffect(() => {
    setVisibleCount(ANDROID_PAGE_SIZE);
  }, [search, libraryFilter]);

  const catalogue = useMemo(
    () => getMergedCatalogue(),
    [customExercises, catalogueRevision],
  );

  const bodyPartFilters = useMemo(
    () => collectBodyParts(catalogue),
    [catalogue],
  );
  const equipmentFilters = useMemo(
    () => collectEquipmentFilters(catalogue),
    [catalogue],
  );

  const sorted = useMemo(
    () => buildFilteredSorted(catalogue, libraryFilter, search),
    [catalogue, libraryFilter, search],
  );

  const filterLabel = labelForFilter(libraryFilter);

  const listLimit = IS_IOS ? sorted.length : visibleCount;
  const listData = useMemo(
    () => buildPagedList(sorted, listLimit),
    [sorted, listLimit],
  );
  const { offsets: itemOffsets, letterIndex } = useMemo(
    () => computeListLayout(listData),
    [listData],
  );

  const hasMore = !IS_IOS && visibleCount < sorted.length;

  const savedSet = useMemo(
    () => new Set(libraryExercises.map((item) => item.name)),
    [libraryExercises],
  );

  const toggleSaved = useCallback(
    (name: string) => {
      if (savedSet.has(name)) {
        if (findExercise(name)?.isCustom) {
          confirmDeleteCustomExercise(name, () => {
            void deleteCustomExercise(name);
          });
          return;
        }
        void removeFromLibrary(name);
      } else {
        if (!promptSignIn(SIGN_IN_TO_SAVE_EXERCISE)) return;
        void addToLibrary(name);
      }
    },
    [savedSet, addToLibrary, removeFromLibrary, deleteCustomExercise],
  );

  const handleEndReached = useCallback(() => {
    if (hasMore) setVisibleCount((prev) => prev + ANDROID_PAGE_SIZE);
  }, [hasMore]);

  const jumpToLetter = useCallback(
    (letter: string) => {
      const target = nearestLetter(letter, new Set(Object.keys(letterIndex)));
      if (!target) return;
      const index = letterIndex[target];
      if (index == null) return;
      listRef.current?.scrollToIndex({
        index,
        animated: false,
        viewPosition: 0,
      });
    },
    [letterIndex],
  );

  const getItemLayout = useCallback(
    (_data: ArrayLike<ListItem> | null | undefined, index: number) => {
      const item = listData[index];
      const length =
        item?.type === "letter"
          ? LETTER_HEIGHT + LIST_GAP
          : CARD_HEIGHT + LIST_GAP;
      return { length, offset: itemOffsets[index] ?? 0, index };
    },
    [itemOffsets, listData],
  );

  const handleScrollToIndexFailed = useCallback(
    (info: { index: number }) => {
      listRef.current?.scrollToOffset({
        offset: itemOffsets[info.index] ?? 0,
        animated: false,
      });
    },
    [itemOffsets],
  );

  const renderItem = useCallback<ListRenderItem<ListItem>>(
    ({ item }) => {
      if (item.type === "letter") {
        return (
          <View style={s.letterWrap}>
            <Text style={s.letter}>{item.letter}</Text>
          </View>
        );
      }
      const { exercise } = item;
      const displayName = formatExerciseDisplayName(exercise.name);
      const saved = savedSet.has(exercise.name);
      return (
        <View style={s.card} testID={`library-row-${exercise.name}`}>
          <View style={s.copy}>
            <Text style={s.name} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={s.category} numberOfLines={1}>
              {exercise.bodyPart ?? exercise.category}
            </Text>
          </View>
          <View style={s.actions}>
            <Pressable
              style={({ pressed }) => [s.iconBtn, pressed && s.iconBtnPressed]}
              onPress={() => setInfoName(exercise.name)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={`About ${displayName}`}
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
              style={({ pressed }) => [s.iconBtn, pressed && s.iconBtnPressed]}
              onPress={() => toggleSaved(exercise.name)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={
                saved
                  ? `Remove ${displayName} from saved`
                  : `Save ${displayName}`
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
    },
    [colors.muted, s, savedSet, toggleSaved],
  );

  const keyExtractor = useCallback(
    (item: ListItem, index: number) =>
      item.type === "letter"
        ? `hdr-${item.letter}-${index}`
        : item.exercise.name,
    [],
  );

  const usableHeight = Math.max(0, listHeight - contentPaddingBottom);
  const indexBarPosition =
    usableHeight > 0
      ? { top: usableHeight * 0.15, height: usableHeight * 0.7 }
      : { top: "15%" as const, height: "70%" as const };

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
              libraryFilter ? s.filterBtnActive : null,
              pressed && s.iconBtnPressed,
            ]}
            onPress={() => setShowFilter(true)}
            accessibilityRole="button"
            accessibilityLabel={
              libraryFilter ? `Filter by ${filterLabel}` : "Filter by"
            }
            testID="library-filter"
          >
            <Ionicons
              name="options-outline"
              size={18}
              color={libraryFilter ? "#FFFFFF" : colors.text}
              pointerEvents="none"
            />
            <Text
              style={[s.filterBtnLabel, libraryFilter && s.filterBtnLabelActive]}
              numberOfLines={1}
            >
              {filterLabel}
            </Text>
          </Pressable>
        </View>
        {catalogueStatus === "loading" && listData.length === 0 ? (
          <CatalogueSkeletonLoader colors={colors} />
        ) : catalogueStatus === "fallback" ? (
          <Text style={s.catalogueHint} testID="library-catalogue-fallback">
            Couldn't load the exercise library
          </Text>
        ) : null}
      </View>

      <View
        style={s.listWrap}
        onLayout={(e) => setListHeight(e.nativeEvent.layout.height)}
      >
        <FlatList
          ref={listRef}
          style={s.scroll}
          data={listData}
          extraData={savedSet}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          getItemLayout={getItemLayout}
          onScrollToIndexFailed={handleScrollToIndexFailed}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.4}
          initialNumToRender={IS_TEST ? 200 : 16}
          maxToRenderPerBatch={IS_TEST ? 200 : 12}
          windowSize={IS_TEST ? 21 : 7}
          removeClippedSubviews={!IS_TEST}
          keyboardShouldPersistTaps="always"
          showsVerticalScrollIndicator={!IS_IOS}
          refreshControl={refreshControl}
          contentContainerStyle={[
            s.scrollContent,
            { paddingBottom: contentPaddingBottom },
            IS_IOS && listData.length > 0 ? s.scrollContentIndexed : null,
          ]}
          ListEmptyComponent={
            catalogueStatus === "loading" || catalogueStatus === "fallback" ? null : (
              <View style={s.empty}>
                <Text style={s.emptyTitle}>NO MATCHES</Text>
                <Text style={s.emptySub}>Try a different search</Text>
              </View>
            )
          }
          ListFooterComponent={
            hasMore ? (
              <Text style={s.loadingMore}>
                Showing {Math.min(visibleCount, sorted.length)} of{" "}
                {sorted.length}
              </Text>
            ) : null
          }
          testID="library-browse-scroll"
        />

        {IS_IOS && listData.length > 0 ? (
          <AlphabetIndexBar
            letters={INDEX_LETTERS}
            onJump={jumpToLetter}
            barStyle={[s.indexBar, indexBarPosition]}
            letterStyle={s.indexLetter}
            letterActiveStyle={s.indexLetterActive}
            hudStyle={s.indexHud}
            hudTextStyle={s.indexHudText}
          />
        ) : null}
      </View>

      <ExerciseInfoSheet
        exerciseName={infoName}
        onClose={() => setInfoName(null)}
        onEditCustom={(name) => {
          if (!promptSignIn(SIGN_IN_TO_SAVE_EXERCISE)) return;
          setInfoName(null);
          setEditName(name);
        }}
      />
      <CustomExerciseSheet
        visible={Boolean(editName)}
        editName={editName}
        onClose={() => setEditName(null)}
      />

      <BottomSheet
        visible={showFilter}
        onClose={() => setShowFilter(false)}
        fitContent
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
          style={{ maxHeight: FILTER_SHEET_MAX_HEIGHT }}
        >
          <Text style={s.filterTitle}>FILTER BY</Text>
          <Text style={s.filterSub}>Focus</Text>
          <View style={s.filterOptions}>
            <Pressable
              style={[s.filterChip, !libraryFilter && s.filterChipActive]}
              onPress={() => {
                setLibraryFilter(null);
                setShowFilter(false);
              }}
              testID="library-filter-all"
            >
              <Text
                style={[
                  s.filterChipLabel,
                  !libraryFilter && s.filterChipLabelActive,
                ]}
              >
                All
              </Text>
            </Pressable>
            {EXERCISE_CATEGORIES.map((category) => {
              const active =
                libraryFilter?.type === "focus" &&
                libraryFilter.value === category;
              return (
                <Pressable
                  key={category}
                  style={[s.filterChip, active && s.filterChipActive]}
                  onPress={() => {
                    setLibraryFilter({ type: "focus", value: category });
                    setShowFilter(false);
                  }}
                  testID={`library-filter-${category}`}
                >
                  <Text
                    style={[
                      s.filterChipLabel,
                      active && s.filterChipLabelActive,
                    ]}
                  >
                    {category}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {bodyPartFilters.length > 0 ? (
            <View style={s.filterSection}>
              <Text style={s.filterSub}>Body part</Text>
              <View style={s.filterOptions}>
                {bodyPartFilters.map((part) => {
                  const active =
                    libraryFilter?.type === "bodyPart" &&
                    libraryFilter.value === part;
                  const label = titleCaseBodyPart(part);
                  return (
                    <Pressable
                      key={part}
                      style={[s.filterChip, active && s.filterChipActive]}
                      onPress={() => {
                        setLibraryFilter({ type: "bodyPart", value: part });
                        setShowFilter(false);
                      }}
                      testID={`library-filter-body-${part}`}
                    >
                      <Text
                        style={[
                          s.filterChipLabel,
                          active && s.filterChipLabelActive,
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
          {equipmentFilters.groups.length > 0 ||
          equipmentFilters.extras.length > 0 ? (
            <View style={s.filterSection}>
              <Text style={s.filterSub}>Equipment</Text>
              <View style={s.filterOptions}>
                {equipmentFilters.groups.map((group) => {
                  const active =
                    libraryFilter?.type === "equipment" &&
                    libraryFilter.value === group.key;
                  return (
                    <Pressable
                      key={group.key}
                      style={[s.filterChip, active && s.filterChipActive]}
                      onPress={() => {
                        setLibraryFilter({
                          type: "equipment",
                          value: group.key,
                        });
                        setShowFilter(false);
                      }}
                      testID={`library-filter-equipment-${group.key}`}
                    >
                      <Text
                        style={[
                          s.filterChipLabel,
                          active && s.filterChipLabelActive,
                        ]}
                      >
                        {group.label}
                      </Text>
                    </Pressable>
                  );
                })}
                {equipmentFilters.extras.map((raw) => {
                  const active =
                    libraryFilter?.type === "equipment" &&
                    libraryFilter.value === raw;
                  const label = titleCaseBodyPart(raw);
                  return (
                    <Pressable
                      key={raw}
                      style={[s.filterChip, active && s.filterChipActive]}
                      onPress={() => {
                        setLibraryFilter({ type: "equipment", value: raw });
                        setShowFilter(false);
                      }}
                      testID={`library-filter-equipment-${raw}`}
                    >
                      <Text
                        style={[
                          s.filterChipLabel,
                          active && s.filterChipLabelActive,
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
        </ScrollView>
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
      maxWidth: 168,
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
    filterSection: {
      marginTop: 20,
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
    listWrap: {
      flex: 1,
      position: "relative",
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: spacing.screenPadding,
    },
    scrollContentIndexed: {
      paddingRight: INDEX_BAR_WIDTH + 10,
    },
    letterWrap: {
      height: LETTER_HEIGHT,
      marginBottom: LIST_GAP,
      justifyContent: "flex-end",
    },
    letter: {
      fontFamily: fonts.display,
      fontSize: 28,
      color: colors.amber,
      letterSpacing: 1,
      lineHeight: 30,
      paddingHorizontal: 2,
    },
    indexBar: {
      position: "absolute",
      right: 6,
      width: INDEX_BAR_WIDTH,
      justifyContent: "space-between",
      alignItems: "center",
      zIndex: 20,
      elevation: 20,
    },
    indexLetter: {
      fontFamily: fonts.bodySemi,
      fontSize: 13,
      lineHeight: 16,
      color: colors.subtext,
      textAlign: "center",
      width: INDEX_BAR_WIDTH,
    },
    indexLetterActive: {
      color: COPPER,
    },
    indexHud: {
      position: "absolute",
      alignSelf: "center",
      top: "38%",
      width: 72,
      height: 72,
      borderRadius: 16,
      backgroundColor: "rgba(193,101,63,0.92)",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 30,
    },
    indexHudText: {
      fontFamily: fonts.display,
      fontSize: 48,
      color: "#FFFFFF",
      lineHeight: 52,
    },
    card: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      height: CARD_HEIGHT,
      marginBottom: LIST_GAP,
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
