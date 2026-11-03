import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { ColorScheme, fonts, radius, spacing } from "../constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";
import { useWorkoutStore } from "../store/workoutStore";
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePullToRefresh } from "../hooks/usePullToRefresh";
import { refreshHistoryScreen } from "../utils/screenRefresh";
import { useTheme } from "../context/ThemeContext";
import { useLocalSearchParams } from "expo-router";
import { goBack } from "../utils/navigation";
import { Ionicons } from "@expo/vector-icons";
import { formatSet } from "../utils/formatWorkout";
import { findExercise } from "../utils/exerciseCatalogue";
import { useTabBarInset } from "../hooks/useTabBarInset";
import {
  DayHistoryGroup,
  HISTORY_RANGE_FILTERS,
  HistoryRangeFilter,
  HistorySort,
  filterHistoryDays,
  formatHistoryCardDate,
  formatHistoryCardMeta,
  formatHistoryMinutes,
  getDayWorkoutSummary,
  getDayWorkoutTitle,
  getHistoryCategories,
  groupHistoryByPeriod,
  groupSessionsByDay,
  sortHistoryDays,
} from "../utils/sessionHistory";
import { formatDuration } from "../utils/formatDuration";
import { ExerciseCategory } from "../data/exerciseTypes";

const COPPER = "#C1653F";

export default function HistoryScreen() {
  const { sessions } = useWorkoutStore();
  const { expand } = useLocalSearchParams<{ expand?: string }>();
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [range, setRange] = useState<HistoryRangeFilter>("all");
  const [sort, setSort] = useState<HistorySort>("newest");
  const [muscleCategory, setMuscleCategory] =
    useState<ExerciseCategory | null>(null);
  const { colors, isDark } = useTheme();
  const tabBarInset = useTabBarInset();
  const s = useMemo(() => createStyles(colors), [colors]);
  const onPullRefresh = useCallback(() => refreshHistoryScreen(), []);
  const { refreshControl } = usePullToRefresh(onPullRefresh);

  const dayGroups = useMemo(() => groupSessionsByDay(sessions), [sessions]);
  const availableCategories = useMemo(
    () => getHistoryCategories(dayGroups),
    [dayGroups],
  );

  useEffect(() => {
    if (expand) setExpandedDay(expand);
  }, [expand]);

  useEffect(() => {
    if (range !== "muscle") return;
    if (
      muscleCategory &&
      availableCategories.includes(muscleCategory)
    ) {
      return;
    }
    setMuscleCategory(availableCategories[0] ?? null);
  }, [range, muscleCategory, availableCategories]);

  const visibleDays = useMemo(() => {
    const filtered = filterHistoryDays(dayGroups, range, {
      category: muscleCategory,
    });
    return sortHistoryDays(filtered, sort);
  }, [dayGroups, range, muscleCategory, sort]);

  const sections = useMemo(
    () => groupHistoryByPeriod(visibleDays),
    [visibleDays],
  );

  const sortActive = sort !== "newest";

  const header = (
    <View style={s.header}>
      <TouchableOpacity
        style={s.iconBtn}
        onPress={() => goBack("/")}
        testID="history-back"
        accessibilityLabel="Go back"
      >
        <Ionicons name="chevron-back" size={20} color={colors.text} />
      </TouchableOpacity>
      <Text style={s.title}>HISTORY</Text>
      <TouchableOpacity
        style={[s.iconBtn, sortActive && s.iconBtnActive]}
        onPress={() =>
          setSort((current) => (current === "newest" ? "oldest" : "newest"))
        }
        accessibilityLabel={
          sort === "newest" ? "Sort oldest first" : "Sort newest first"
        }
        testID="history-sort"
      >
        <Ionicons
          name="swap-vertical"
          size={18}
          color={sortActive ? COPPER : colors.text}
        />
      </TouchableOpacity>
    </View>
  );

  const filters = (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.filters}
        style={s.filtersScroll}
      >
        {HISTORY_RANGE_FILTERS.map((item) => {
          const active = range === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[s.filterChip, active && s.filterChipActive]}
              onPress={() => setRange(item.id)}
              activeOpacity={0.85}
              testID={`history-filter-${item.id}`}
            >
              <Text style={[s.filterText, active && s.filterTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {range === "muscle" && availableCategories.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.filters}
          style={s.muscleScroll}
        >
          {availableCategories.map((category) => {
            const active = muscleCategory === category;
            return (
              <TouchableOpacity
                key={category}
                style={[s.muscleChip, active && s.muscleChipActive]}
                onPress={() => setMuscleCategory(category)}
                activeOpacity={0.85}
                testID={`history-muscle-${category}`}
              >
                <Text
                  style={[s.muscleChipText, active && s.muscleChipTextActive]}
                >
                  {category}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}
    </>
  );

  if (sessions.length === 0) {
    return (
      <SafeAreaView style={s.safe} edges={["top"]}>
        {header}
        {filters}
        <ScrollView
          contentContainerStyle={[s.empty, { flexGrow: 1, paddingBottom: tabBarInset }]}
          refreshControl={refreshControl}
          testID="history-empty-scroll"
        >
          <Text style={s.emptyTitle}>NO HISTORY</Text>
          <Text style={s.emptySub}>Complete a session to see it here</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      {header}
      {filters}

      <ScrollView
        contentContainerStyle={[s.list, { paddingBottom: tabBarInset }]}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        testID="history-scroll"
      >
        {sections.length === 0 ? (
          <View style={s.emptyInline}>
            <Text style={s.emptyTitle}>NO WORKOUTS</Text>
            <Text style={s.emptySub}>Nothing in this filter yet</Text>
          </View>
        ) : (
          sections.map((section) => (
            <View key={section.id} style={s.section}>
              <Text style={s.sectionLabel}>{section.title}</Text>
              {section.days.map((day) => (
                <HistoryDayCard
                  key={day.dayKey}
                  day={day}
                  expanded={expandedDay === day.dayKey}
                  onPress={() =>
                    setExpandedDay(
                      expandedDay === day.dayKey ? null : day.dayKey,
                    )
                  }
                  styles={s}
                  isDark={isDark}
                />
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function HistoryDayCard({
  day,
  expanded,
  onPress,
  styles: s,
  isDark,
}: {
  day: DayHistoryGroup;
  expanded: boolean;
  onPress: () => void;
  styles: ReturnType<typeof createStyles>;
  isDark: boolean;
}) {
  const summary = getDayWorkoutSummary(day.sessions);
  const title = getDayWorkoutTitle(day.sessions);
  const duration = formatHistoryMinutes(summary.totalDurationMs);
  const meta = formatHistoryCardMeta(summary);

  return (
    <TouchableOpacity
      style={[s.card, expanded && s.cardOpen]}
      onPress={onPress}
      activeOpacity={0.85}
      testID={`history-day-${day.dayKey}`}
    >
      <View style={s.cardTop}>
        <Text style={s.cardDate}>{formatHistoryCardDate(day.date)}</Text>
        {duration ? <Text style={s.cardDuration}>{duration}</Text> : null}
      </View>
      <Text style={s.cardTitle}>{title}</Text>
      <Text style={s.cardMeta}>{meta}</Text>

      {expanded ? (
        <View style={s.breakdown}>
          <View style={s.divider} />
          {day.sessions.map((session, sessionIndex) => {
            const sessionDuration =
              session.elapsedMs != null && session.elapsedMs >= 1000
                ? formatDuration(Math.floor(session.elapsedMs / 1000))
                : null;

            return (
              <View key={session.id} style={s.sessionSection}>
                {day.sessions.length > 1 ? (
                  <Text style={s.sessionLabel}>
                    Session {sessionIndex + 1}
                    {sessionDuration ? ` · ${sessionDuration}` : ""}
                  </Text>
                ) : sessionDuration ? (
                  <Text style={s.sessionLabel}>{sessionDuration}</Text>
                ) : null}
                {session.exercises.map((ex) => {
                  if (ex.sets.length === 0) return null;
                  const repLabel = findExercise(ex.name)?.repLabel;

                  return (
                    <View
                      key={`${session.id}-${ex.name}`}
                      style={[
                        s.exCard,
                        !isDark && { backgroundColor: "#F7F5F2" },
                      ]}
                    >
                      <Text style={s.exName}>{ex.name}</Text>
                      {ex.sets.map((set, si) => (
                        <View
                          key={`${session.id}-${ex.name}-set-${si}`}
                          style={s.setRow}
                        >
                          <Text style={s.setInfo}>
                            <Text style={s.setNum}>#{si + 1} </Text>
                            {formatSet(set.weight, set.reps, repLabel)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  );
                })}
              </View>
            );
          })}
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingHorizontal: spacing.screenPadding,
      paddingTop: 8,
      paddingBottom: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    iconBtn: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    iconBtnActive: {
      borderColor: COPPER,
      backgroundColor: "rgba(193,101,63,0.12)",
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 28,
      color: colors.text,
      letterSpacing: 2,
      lineHeight: 32,
      textAlign: "center",
      flex: 1,
    },
    filtersScroll: {
      flexGrow: 0,
      marginBottom: 8,
    },
    muscleScroll: {
      flexGrow: 0,
      marginBottom: 8,
    },
    filters: {
      paddingHorizontal: spacing.screenPadding,
      gap: 8,
      paddingBottom: 4,
    },
    filterChip: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 999,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    filterChipActive: {
      backgroundColor: COPPER,
      borderColor: COPPER,
    },
    filterText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 13,
      color: colors.text,
    },
    filterTextActive: {
      color: "#FFFFFF",
    },
    muscleChip: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.border,
    },
    muscleChipActive: {
      borderColor: COPPER,
      backgroundColor: "rgba(193,101,63,0.16)",
    },
    muscleChipText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 12,
      color: colors.subtext,
    },
    muscleChipTextActive: {
      color: COPPER,
    },
    list: {
      paddingHorizontal: spacing.screenPadding,
      paddingTop: 8,
      gap: 18,
    },
    section: {
      gap: 10,
    },
    sectionLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 1.4,
      color: colors.muted,
      marginBottom: 2,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      paddingHorizontal: 18,
      paddingVertical: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardOpen: {
      borderColor: "rgba(193,101,63,0.45)",
    },
    cardTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    cardDate: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 0.8,
      color: colors.muted,
      textTransform: "uppercase",
    },
    cardDuration: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.muted,
    },
    cardTitle: {
      fontFamily: fonts.display,
      fontSize: 26,
      letterSpacing: 1,
      color: colors.text,
      lineHeight: 30,
      marginBottom: 6,
    },
    cardMeta: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.subtext,
    },
    breakdown: {
      marginTop: 14,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
      marginBottom: 12,
    },
    sessionSection: {
      marginBottom: 4,
    },
    sessionLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      color: colors.muted,
      letterSpacing: 1,
      marginBottom: 8,
      textTransform: "uppercase",
    },
    exCard: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: 12,
      marginBottom: 10,
      backgroundColor: colors.background,
    },
    exName: {
      fontFamily: fonts.bodyMedium,
      fontSize: 13,
      color: colors.text,
      marginBottom: 8,
    },
    setRow: {
      backgroundColor: colors.surface,
      borderRadius: 5,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 8,
      marginBottom: 6,
    },
    setInfo: {
      fontFamily: fonts.mono,
      fontSize: 12,
      color: colors.text,
    },
    setNum: {
      color: colors.muted,
      fontSize: 10,
    },
    empty: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 24,
    },
    emptyInline: {
      paddingVertical: 48,
      alignItems: "center",
    },
    emptyTitle: {
      fontFamily: fonts.display,
      fontSize: 36,
      color: colors.border,
      letterSpacing: 2,
    },
    emptySub: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
      marginTop: 8,
      textAlign: "center",
    },
  });
}
