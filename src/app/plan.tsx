import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { ColorScheme, fonts } from "../constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";
import { isDayConfigured } from "../data/exerciseTypes";
import {
  ExerciseTagId,
  filterLibraryByTag,
  findExercise,
  getActiveLibraryTags,
  getCatalogueGrouped,
  getExerciseTagLabel,
} from "../utils/exerciseCatalogue";
import { useWorkoutStore } from "../store/workoutStore";
import AddExerciseSheet from "../components/AddExerciseSheet";
import RemoveButton from "../components/RemoveButton";
import ScheduleWeekNavigator from "../components/ScheduleWeekNavigator";
import ScheduleDayCard from "../components/ScheduleDayCard";
import { router, useLocalSearchParams } from "expo-router";
import { useTheme } from "../context/ThemeContext";
import { useTabBarInset } from "../hooks/useTabBarInset";
import {
  buildPlanWeekStrip,
  formatPlanDoneSummary,
  formatScheduleDayLabel,
  shiftWeek,
} from "../utils/planWeek";
import {
  getCalendarDayKey,
  getDayWorkoutSummary,
} from "../utils/sessionHistory";

export default function PlanScreen() {
  const { colors } = useTheme();
  const tabBarInset = useTabBarInset();
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [tab, setTab] = useState<"schedule" | "library">("schedule");
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const [libraryTag, setLibraryTag] = useState<ExerciseTagId | null>(null);
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const dayOffsetsRef = useRef<Record<string, number>>({});
  const hasAnchoredTodayRef = useRef(false);
  const {
    libraryExercises,
    weeklySchedule,
    sessions,
    finishedForTodayDate,
    removeFromLibrary,
  } = useWorkoutStore();

  const weekRef = useMemo(
    () => shiftWeek(new Date(), weekOffset),
    [weekOffset],
  );
  const weekStrip = useMemo(
    () =>
      buildPlanWeekStrip(
        sessions,
        weeklySchedule,
        weekRef,
        finishedForTodayDate,
      ),
    [sessions, weeklySchedule, weekRef, finishedForTodayDate],
  );

  const sessionsByDayKey = useMemo(() => {
    const map = new Map<string, typeof sessions>();
    for (const session of sessions) {
      const key = getCalendarDayKey(session.date);
      const list = map.get(key);
      if (list) list.push(session);
      else map.set(key, [session]);
    }
    return map;
  }, [sessions]);

  const availableTags = useMemo(
    () => getActiveLibraryTags(libraryExercises),
    [libraryExercises],
  );

  const filteredLibrary = useMemo(
    () => filterLibraryByTag(libraryExercises, libraryTag),
    [libraryExercises, libraryTag],
  );

  const libByCategory = useMemo(
    () => getCatalogueGrouped({ names: filteredLibrary }),
    [filteredLibrary],
  );

  const hasFilteredResults = Object.keys(libByCategory).length > 0;

  const scrollToDayKey = useCallback((dayKey: string) => {
    const y = dayOffsetsRef.current[dayKey];
    if (y == null) return;
    scrollRef.current?.scrollTo({
      y: Math.max(0, y - 8),
      animated: true,
    });
  }, []);

  const selectTab = (next: "schedule" | "library") => {
    setTab(next);
    if (next === "schedule") {
      setWeekOffset(0);
      hasAnchoredTodayRef.current = false;
    }
  };

  useEffect(() => {
    if (tabParam === "library") {
      setTab("library");
    }
  }, [tabParam]);

  useEffect(() => {
    if (libraryTag && !availableTags.includes(libraryTag)) {
      setLibraryTag(null);
    }
  }, [libraryTag, availableTags]);

  useEffect(() => {
    if (tab !== "schedule") {
      hasAnchoredTodayRef.current = false;
      return;
    }
    if (weekOffset !== 0 || hasAnchoredTodayRef.current) return;

    const today = weekStrip.days.find((day) => day.isToday);
    if (!today) return;

    const timer = setTimeout(() => {
      if (dayOffsetsRef.current[today.dayKey] == null) return;
      scrollToDayKey(today.dayKey);
      hasAnchoredTodayRef.current = true;
    }, 60);

    return () => clearTimeout(timer);
  }, [tab, weekOffset, weekStrip.days, scrollToDayKey]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>YOUR PLAN</Text>
      </View>

      <View style={styles.tabs}>
        {(["schedule", "library"] as const).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => selectTab(t)}
            style={[styles.tab, tab === t && styles.tabActive]}
          >
            <Text style={[styles.tabLabel, tab === t && styles.tabLabelActive]}>
              {t === "schedule" ? "SCHEDULE" : "LIBRARY"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.scroll, { paddingBottom: tabBarInset }]}
        testID="plan-scroll"
      >
        {tab === "schedule" && (
          <View>
            <ScheduleWeekNavigator
              label={weekStrip.label}
              days={weekStrip.days}
              legend={weekStrip.legend}
              onPrevWeek={() => {
                hasAnchoredTodayRef.current = true;
                setWeekOffset((value) => value - 1);
              }}
              onNextWeek={() => {
                hasAnchoredTodayRef.current = true;
                setWeekOffset((value) => value + 1);
              }}
              onPressDay={(day) => scrollToDayKey(day.dayKey)}
            />

            {weekStrip.days.map((day) => {
              const schedule = weeklySchedule[day.day];
              const daySessions = sessionsByDayKey.get(day.dayKey) ?? [];
              const doneSummary =
                day.status === "done"
                  ? formatPlanDoneSummary(getDayWorkoutSummary(daySessions))
                  : null;

              return (
                <View
                  key={day.dayKey}
                  onLayout={(event) => {
                    dayOffsetsRef.current[day.dayKey] =
                      event.nativeEvent.layout.y;
                  }}
                >
                  <ScheduleDayCard
                    day={day.day}
                    dayLabel={formatScheduleDayLabel(day.dayKey)}
                    status={day.status}
                    isToday={day.isToday}
                    schedule={isDayConfigured(schedule) ? schedule : undefined}
                    doneSummary={doneSummary || null}
                    onPress={() =>
                      router.push({
                        pathname: "/day-setup",
                        params: { day: day.day },
                      })
                    }
                  />
                </View>
              );
            })}
          </View>
        )}

        {tab === "library" && (
          <View style={styles.libWrap}>
            {libraryExercises.length === 0 ? (
              <View style={styles.libEmpty}>
                <Text style={styles.libEmptyTitle}>NO EXERCISES YET</Text>
                <Text style={styles.libEmptySub}>
                  Build your own library to use when logging sessions
                </Text>
              </View>
            ) : (
              <>
                {availableTags.length > 0 && (
                  <View style={styles.tagFilterSection}>
                    <Text style={styles.tagFilterLabel}>FILTER BY TAG</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.tagFilterRow}
                    >
                      <TouchableOpacity
                        style={[
                          styles.tagFilterPill,
                          !libraryTag && styles.tagFilterPillActive,
                        ]}
                        onPress={() => setLibraryTag(null)}
                      >
                        <Text
                          style={[
                            styles.tagFilterPillText,
                            !libraryTag && styles.tagFilterPillTextActive,
                          ]}
                        >
                          All
                        </Text>
                      </TouchableOpacity>
                      {availableTags.map((tag) => {
                        const active = libraryTag === tag;
                        return (
                          <TouchableOpacity
                            key={tag}
                            style={[
                              styles.tagFilterPill,
                              active && styles.tagFilterPillActive,
                            ]}
                            onPress={() => setLibraryTag(active ? null : tag)}
                          >
                            <Text
                              style={[
                                styles.tagFilterPillText,
                                active && styles.tagFilterPillTextActive,
                              ]}
                            >
                              {getExerciseTagLabel(tag)}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                )}

                {!hasFilteredResults ? (
                  <View style={styles.libEmpty}>
                    <Text style={styles.libEmptyTitle}>NO MATCHES</Text>
                    <Text style={styles.libEmptySub}>
                      No exercises in your library match this tag
                    </Text>
                  </View>
                ) : (
                  Object.entries(libByCategory).map(([cat, exs]) => {
                    const open = expandedCat === cat;
                    return (
                      <View key={cat} style={styles.catCard}>
                        <TouchableOpacity
                          onPress={() => setExpandedCat(open ? null : cat)}
                          style={styles.catHeader}
                        >
                          <Text style={styles.catTitle}>{cat}</Text>
                          <Text style={styles.catCount}>
                            {open
                              ? "▲"
                              : `${exs.length} exercise${exs.length !== 1 ? "s" : ""} ▼`}
                          </Text>
                        </TouchableOpacity>
                        {open && (
                          <View style={styles.catBody}>
                            {exs.map((ex) => {
                              const exercise = findExercise(ex);
                              const tags = exercise?.tags ?? [];
                              const isCustom = exercise?.isCustom;
                              return (
                                <View key={ex} style={styles.libExRow}>
                                  <View style={styles.libExInfo}>
                                    <Text style={styles.libExName}>{ex}</Text>
                                    {(isCustom || tags.length > 0) && (
                                      <View style={styles.libExTagRow}>
                                        {isCustom && (
                                          <View style={styles.libExTag}>
                                            <Text style={styles.libExTagText}>
                                              Custom
                                            </Text>
                                          </View>
                                        )}
                                        {tags.map((tag) => (
                                          <View
                                            key={tag}
                                            style={styles.libExTag}
                                          >
                                            <Text style={styles.libExTagText}>
                                              {getExerciseTagLabel(tag)}
                                            </Text>
                                          </View>
                                        ))}
                                      </View>
                                    )}
                                  </View>
                                  <RemoveButton
                                    onPress={() => removeFromLibrary(ex)}
                                  />
                                </View>
                              );
                            })}
                          </View>
                        )}
                      </View>
                    );
                  })
                )}
              </>
            )}

            <TouchableOpacity
              style={styles.addExercisesBtn}
              onPress={() => setShowAddSheet(true)}
            >
              <Text style={styles.addExercisesBtnText}>+ ADD EXERCISES</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <AddExerciseSheet
        visible={showAddSheet}
        onClose={() => setShowAddSheet(false)}
      />
    </SafeAreaView>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingHorizontal: 20,
      paddingTop: 0,
      paddingBottom: 12,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 28,
      color: colors.text,
      letterSpacing: 2,
      lineHeight: 36,
      includeFontPadding: false,
    },
    tabs: {
      flexDirection: "row",
      marginHorizontal: 20,
      marginBottom: 8,
      padding: 4,
      borderRadius: 999,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    tab: {
      flex: 1,
      paddingVertical: 10,
      alignItems: "center",
      borderRadius: 999,
    },
    tabActive: {
      backgroundColor: colors.elevated,
    },
    tabLabel: {
      fontFamily: fonts.bodySemi,
      fontSize: 12,
      color: colors.muted,
      letterSpacing: 1.2,
    },
    tabLabelActive: {
      color: colors.text,
    },
    scroll: {
      padding: 20,
    },
    dayRow: {
      marginBottom: 16,
      marginHorizontal: -4,
      maxHeight: 45,
    },
    dayPill: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: colors.surface,
      marginHorizontal: 4,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      minWidth: 56,
    },
    dayPillActive: {
      backgroundColor: colors.amber,
      borderColor: colors.amber,
    },
    dayPillRest: {
      opacity: 0.5,
    },
    dayPillText: {
      fontFamily: fonts.display,
      fontSize: 14,
      color: colors.muted,
      letterSpacing: 1,
    },
    dayPillTextActive: {
      color: colors.background,
    },
    todayDot: {
      width: 4,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.amber,
      marginTop: 3,
    },
    todayDotActive: {
      backgroundColor: colors.background,
    },
    badge: {
      borderWidth: 1,
      borderRadius: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    badgeText: {
      fontFamily: fonts.body,
      fontSize: 12,
      fontWeight: "500",
    },
    restText: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.muted,
      lineHeight: 22,
    },
    exList: {
      gap: 14,
    },
    exRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    exLeft: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      flex: 1,
    },
    exNum: {
      fontFamily: fonts.mono,
      fontSize: 11,
      color: colors.muted,
      minWidth: 24,
      marginTop: 2,
    },
    exName: {
      fontFamily: fonts.bodyMedium,
      fontSize: 14,
      color: colors.text,
    },
    exNote: {
      fontFamily: fonts.body,
      fontSize: 11,
      color: colors.muted,
      marginTop: 2,
    },
    exSets: {
      fontFamily: fonts.mono,
      fontSize: 12,
      color: colors.amber,
    },
    libWrap: {
      gap: 10,
      paddingHorizontal: 4,
    },
    tagFilterSection: {
      marginBottom: 4,
    },
    tagFilterLabel: {
      fontFamily: fonts.body,
      fontSize: 10,
      color: colors.muted,
      letterSpacing: 2,
      marginBottom: 8,
    },
    tagFilterRow: {
      flexDirection: "row",
      gap: 6,
      paddingBottom: 4,
    },
    tagFilterPill: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 7,
    },
    tagFilterPillActive: {
      backgroundColor: colors.amber + "22",
      borderColor: colors.amber + "66",
    },
    tagFilterPillText: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.muted,
    },
    tagFilterPillTextActive: {
      color: colors.amber,
    },
    catCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    catHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      padding: 16,
    },
    catTitle: {
      fontFamily: fonts.bodyMedium,
      fontSize: 14,
      color: colors.text,
    },
    catCount: {
      fontFamily: fonts.body,
      fontSize: 11,
      color: colors.muted,
    },
    catBody: {
      borderTopWidth: 1,
      borderColor: colors.border,
    },
    libExRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderColor: colors.border,
      gap: 12,
    },
    libExInfo: {
      flex: 1,
      gap: 6,
    },
    libExName: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.text,
    },
    libExTagRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 4,
    },
    libExTag: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    libExTagText: {
      fontFamily: fonts.body,
      fontSize: 9,
      color: colors.muted,
    },
    libEmpty: {
      alignItems: "center",
      paddingVertical: 40,
      paddingHorizontal: 20,
    },
    libEmptyTitle: {
      fontFamily: fonts.display,
      fontSize: 24,
      color: colors.border,
      letterSpacing: 2,
      marginBottom: 8,
    },
    libEmptySub: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
      textAlign: "center",
      lineHeight: 20,
    },
    addExercisesBtn: {
      borderWidth: 1,
      borderColor: colors.amber + "66",
      borderRadius: 8,
      padding: 14,
      alignItems: "center",
      marginTop: 8,
    },
    addExercisesBtnText: {
      fontFamily: fonts.display,
      fontSize: 16,
      color: colors.amber,
      letterSpacing: 1,
    },
  });
}
