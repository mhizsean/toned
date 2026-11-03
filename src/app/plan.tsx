import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import { ColorScheme, fonts } from "../constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";
import { isDayConfigured } from "../data/exerciseTypes";
import { useWorkoutStore } from "../store/workoutStore";
import LibraryBrowse from "../components/LibraryBrowse";
import SavedExercisesSheet from "../components/SavedExercisesSheet";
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
import { usePullToRefresh } from "../hooks/usePullToRefresh";
import {
  refreshLibraryCatalogue,
  refreshPlanScreen,
} from "../utils/screenRefresh";

const COPPER = "#C1653F";

export default function PlanScreen() {
  const { colors } = useTheme();
  const tabBarInset = useTabBarInset();
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [tab, setTab] = useState<"schedule" | "library">("schedule");
  const [weekOffset, setWeekOffset] = useState(0);
  const [showSavedSheet, setShowSavedSheet] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const dayOffsetsRef = useRef<Record<string, number>>({});
  const hasAnchoredTodayRef = useRef(false);
  const {
    weeklySchedule,
    sessions,
    finishedForTodayDate,
    libraryExercises,
  } = useWorkoutStore();
  const savedCount = libraryExercises.length;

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

  const onPullRefresh = useCallback(() => refreshPlanScreen(), []);
  const { refreshControl } = usePullToRefresh(onPullRefresh);
  const onLibraryRefresh = useCallback(() => refreshLibraryCatalogue(), []);
  const { refreshControl: libraryRefreshControl } =
    usePullToRefresh(onLibraryRefresh);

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
        <Text style={styles.title}>
          {tab === "library" ? "YOUR LIBRARY" : "YOUR PLAN"}
        </Text>
        {tab === "library" ? (
          <TouchableOpacity
            style={styles.savedPill}
            onPress={() => setShowSavedSheet(true)}
            activeOpacity={0.85}
            testID="library-saved-pill"
          >
            <Ionicons name="bookmark" size={14} color="#FFFFFF" />
            <Text style={styles.savedPillText}>Saved · {savedCount}</Text>
          </TouchableOpacity>
        ) : null}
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

      {tab === "library" ? (
        <LibraryBrowse
          contentPaddingBottom={tabBarInset}
          refreshControl={libraryRefreshControl}
        />
      ) : (
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[styles.scroll, { paddingBottom: tabBarInset }]}
          refreshControl={refreshControl}
          testID="plan-scroll"
        >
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
        </ScrollView>
      )}

      <SavedExercisesSheet
        visible={showSavedSheet}
        onClose={() => setShowSavedSheet(false)}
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
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    title: {
      flexShrink: 1,
      fontFamily: fonts.display,
      fontSize: 28,
      color: colors.text,
      letterSpacing: 2,
      lineHeight: 36,
      includeFontPadding: false,
    },
    savedPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: COPPER,
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    savedPillText: {
      fontFamily: fonts.bodySemi,
      fontSize: 13,
      color: "#FFFFFF",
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
  });
}
