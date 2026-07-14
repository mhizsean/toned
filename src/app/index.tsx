import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from "react-native";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { formatDate, SESSION_DATE_FORMAT } from "../constants/storage";
import { useWorkoutStore } from "../store/workoutStore";
import { calculatePRs } from "../utils/prCalculations";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useTheme } from "../context/ThemeContext";
import { useMemo } from "react";
import { useToday } from "../hooks/useToday";
import { useTabBarInset } from "../hooks/useTabBarInset";
import { WorkoutSet } from "../types";
import EmptyTodayPlanCard from "../components/EmptyTodayPlanCard";
import TodayPlanHeroCard from "../components/TodayPlanHeroCard";
import WeekProgressCard from "../components/WeekProgressCard";
import GetStartedTimeline, {
  GetStartedStepId,
} from "../components/GetStartedTimeline";
import ExerciseTag, { ExerciseTagRow } from "../components/ExerciseTag";
import { pluralize } from "../utils/text";
import { isDoneForToday, isSameCalendarDay } from "../utils/todayWorkout";
import {
  formatDaySummary,
  getCalendarDayKey,
  getDayWorkoutSummary,
} from "../utils/sessionHistory";
import { formatDuration } from "../utils/formatDuration";
import { getCurrentStreak } from "../utils/streak";
import { buildWeekProgress, formatStreakChip } from "../utils/homeWeek";
import { isDayConfigured } from "../data/exerciseTypes";

export default function HomeScreen() {
  const today = useToday();
  const tabBarInset = useTabBarInset();
  const {
    sessions,
    activeSession,
    startSession,
    resumeSessionTimer,
    weeklySchedule,
    libraryExercises,
    finishedForTodayDate,
  } = useWorkoutStore();
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const hasLibrary = libraryExercises.length > 0;
  const hasSchedule = useMemo(
    () => Object.values(weeklySchedule).some((day) => isDayConfigured(day)),
    [weeklySchedule],
  );

  const todayPlan = weeklySchedule[today];
  const hasTodayPlan = Boolean(todayPlan);
  const showEmptyOnboarding = !hasTodayPlan && !activeSession;
  const totalPRs = Object.keys(calculatePRs(sessions)).length;
  const doneForToday = isDoneForToday(
    todayPlan,
    sessions,
    finishedForTodayDate,
  );

  const weekProgress = useMemo(() => buildWeekProgress(sessions), [sessions]);
  const streakDays = useMemo(() => getCurrentStreak(sessions), [sessions]);
  const streakChip = formatStreakChip(streakDays);
  const weekCount = weekProgress.completedCount;

  const doneSummary = useMemo(() => {
    const todaySessions = sessions.filter((session) =>
      isSameCalendarDay(session.date),
    );
    if (todaySessions.length === 0) return "Great work";

    const summary = getDayWorkoutSummary(todaySessions);
    const parts = ["Great work"];
    if (summary.totalDurationMs >= 1000) {
      parts.push(formatDuration(Math.floor(summary.totalDurationMs / 1000)));
    }
    if (summary.setCount > 0) {
      parts.push(pluralize(summary.setCount, "set"));
    }
    if (summary.topWeight != null && summary.topWeight > 0) {
      parts.push(`${summary.topWeight}kg top`);
    } else if (summary.topTimedSeconds != null) {
      parts.push(`${formatDaySummary({
        ...summary,
        totalDurationMs: 0,
      }).replace(/^top /, "")} top`);
    }
    return parts.join(" · ");
  }, [sessions]);

  // Signed-in name comes later with accounts; local-only greeting for now.
  const greeting = "Hi 👋🏾";

  const handleStartWithPlan = async () => {
    if (!todayPlan || todayPlan.type === "rest") return;
    const exercises = todayPlan.exercises.map((ex) => ({
      name: ex.name,
      sets: [] as WorkoutSet[],
    }));
    await startSession(exercises);
    router.replace("/session");
  };

  const handleStartBlank = async () => {
    await startSession();
    router.replace("/session");
  };

  const handleLogAnotherWorkout = async () => {
    if (!hasLibrary) return;
    await startSession();
    router.replace("/session");
  };

  const openPlan = () => {
    router.push("/plan");
  };

  const openPlanLibrary = () => {
    router.push({ pathname: "/plan", params: { tab: "library" } });
  };

  const handleGetStartedStep = (id: GetStartedStepId) => {
    if (id === "library") {
      openPlanLibrary();
      return;
    }
    if (id === "schedule") {
      openPlan();
      return;
    }
    if (!hasLibrary) {
      openPlanLibrary();
      return;
    }
    void handleStartBlank();
  };

  const openDayHistory = (date: string) => {
    router.navigate({
      pathname: "/history",
      params: { expand: getCalendarDayKey(date) },
    });
  };

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: tabBarInset }]}
      >
        <View style={s.header}>
          <View style={s.headerText}>
            <Text style={s.greeting} testID="home-greeting">
              {greeting}
            </Text>
            <Text style={s.date}>{formatDate()}</Text>
          </View>

          <View style={s.streakChip} testID="home-streak-chip">
            <Text style={s.streakEmoji}>🔥</Text>
            <Text style={s.streakValue}>{streakChip}</Text>
          </View>
        </View>

        <View style={s.statsRow}>
          <View style={s.statBox}>
            <Text style={[s.statNum, sessions.length === 0 && s.statNumMuted]}>
              {sessions.length}
            </Text>
            <Text style={s.statLabel}>SESSIONS</Text>
          </View>
          <View style={s.statBox}>
            <Text style={[s.statNum, weekCount === 0 && s.statNumMuted]}>
              {weekCount}
            </Text>
            <Text style={s.statLabel}>THIS WEEK</Text>
          </View>
          <View style={s.statBox}>
            <Text style={[s.statNum, totalPRs === 0 && s.statNumMuted]}>
              {totalPRs}
            </Text>
            <Text style={s.statLabel}>PRs</Text>
          </View>
        </View>

        {!showEmptyOnboarding ? (
          <WeekProgressCard
            days={weekProgress.days}
            completedCount={weekProgress.completedCount}
            doneForToday={doneForToday}
          />
        ) : null}

        {activeSession ? (
          <View style={s.activeBanner}>
            <View style={s.activeBannerCopy}>
              <Text style={s.activeBannerTitle}>SESSION IN PROGRESS</Text>
              <Text style={s.activeBannerSub}>
                {`${pluralize(activeSession.exercises.length, "exercise")} logged`}
              </Text>
            </View>
            <TouchableOpacity
              style={s.resumeBtn}
              onPress={() => {
                resumeSessionTimer();
                router.replace("/session");
              }}
            >
              <Text style={s.resumeBtnText}>RESUME →</Text>
            </TouchableOpacity>
          </View>
        ) : !hasTodayPlan ? (
          <>
            <EmptyTodayPlanCard onSetupWeek={openPlan} />
            <GetStartedTimeline
              hasLibrary={hasLibrary}
              hasSchedule={hasSchedule}
              hasSessions={sessions.length > 0}
              onPressStep={handleGetStartedStep}
            />
          </>
        ) : todayPlan ? (
          <TodayPlanHeroCard
            plan={todayPlan}
            canStart={hasLibrary}
            doneForToday={doneForToday}
            doneSummary={doneSummary}
            onStartWithPlan={handleStartWithPlan}
            onStartBlank={handleStartBlank}
            onLogAnother={handleLogAnotherWorkout}
          />
        ) : null}

        {sessions.length > 0 && (
          <View style={s.recentWrap}>
            <Text style={s.sectionLabel}>RECENT SESSIONS</Text>

            {sessions.slice(0, 3).map((session) => {
              const summary = getDayWorkoutSummary([session]);
              const metaParts: { text: string; accent?: boolean }[] = [];
              if (summary.totalDurationMs >= 1000) {
                metaParts.push({
                  text: formatDuration(
                    Math.floor(summary.totalDurationMs / 1000),
                  ),
                });
              }
              if (summary.setCount > 0) {
                metaParts.push({ text: pluralize(summary.setCount, "set") });
              }
              if (summary.topWeight != null && summary.topWeight > 0) {
                metaParts.push({
                  text: `${summary.topWeight}kg top`,
                  accent: true,
                });
              } else if (summary.topTimedSeconds != null) {
                metaParts.push({
                  text: `${formatDaySummary({
                    ...summary,
                    totalDurationMs: 0,
                  }).replace(/^top /, "")} top`,
                  accent: true,
                });
              }

              return (
                <TouchableOpacity
                  key={session.id}
                  style={s.sessionCard}
                  onPress={() => openDayHistory(session.date)}
                  activeOpacity={0.8}
                >
                  <View style={s.sessionCardTop}>
                    <Text style={s.sessionDate}>
                      {formatDate(session.date, SESSION_DATE_FORMAT)}
                    </Text>
                    <Text style={s.sessionVol}>
                      {pluralize(session.exercises.length, "exercise")} ›
                    </Text>
                  </View>

                  {metaParts.length > 0 ? (
                    <Text style={s.sessionMeta}>
                      {metaParts.map((part, index) => (
                        <Text
                          key={`${session.id}-meta-${index}`}
                          style={part.accent ? s.sessionMetaAccent : undefined}
                        >
                          {index > 0 ? " · " : ""}
                          {part.text}
                        </Text>
                      ))}
                    </Text>
                  ) : null}

                  <ExerciseTagRow>
                    {session.exercises.map((exercise) => (
                      <ExerciseTag key={exercise.name} name={exercise.name} />
                    ))}
                  </ExerciseTagRow>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scroll: {
      padding: spacing.screenPadding,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: spacing.sectionGap,
    },
    headerText: {
      flex: 1,
      paddingRight: 12,
    },
    greeting: {
      fontFamily: fonts.display,
      fontSize: 34,
      color: colors.text,
      letterSpacing: 1,
      lineHeight: 36,
      includeFontPadding: false,
    },
    date: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.subtext,
      letterSpacing: 2,
      marginTop: 6,
    },
    streakChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.activeBanner,
      borderWidth: 1,
      borderColor: colors.amberDim,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    streakEmoji: {
      fontSize: 12,
    },
    streakValue: {
      fontFamily: fonts.bodySemi,
      fontSize: 12,
      color: colors.amber,
      letterSpacing: 0.5,
    },
    statsRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: spacing.sectionGap,
    },
    statBox: {
      flex: 1,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: 12,
      alignItems: "center",
    },
    statNum: {
      fontFamily: fonts.monoBold,
      fontSize: 26,
      color: colors.amber,
    },
    statNumMuted: {
      color: colors.muted,
    },
    statLabel: {
      fontFamily: fonts.body,
      fontSize: 9,
      color: colors.subtext,
      letterSpacing: 1,
      marginTop: 4,
    },
    recentWrap: {
      marginTop: 0,
    },
    sectionLabel: {
      fontFamily: fonts.body,
      fontSize: 10,
      color: colors.subtext,
      letterSpacing: 2,
      marginBottom: 10,
    },
    sessionCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.lg,
      padding: spacing.cardPadding,
      marginBottom: spacing.itemGap,
    },
    sessionCardTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 6,
    },
    sessionDate: {
      fontFamily: fonts.bodySemi,
      fontSize: 13,
      color: colors.text,
    },
    sessionVol: {
      fontFamily: fonts.bodyMedium,
      fontSize: 12,
      color: colors.amber,
    },
    sessionMeta: {
      fontFamily: fonts.mono,
      fontSize: 11,
      color: colors.subtext,
      marginBottom: 10,
    },
    sessionMetaAccent: {
      color: colors.amber,
    },
    activeBanner: {
      backgroundColor: colors.activeBanner,
      borderWidth: 1,
      borderColor: colors.amberDim,
      borderRadius: radius.lg,
      padding: spacing.cardPadding,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: spacing.sectionGap,
      gap: 12,
    },
    activeBannerCopy: {
      flex: 1,
    },
    activeBannerTitle: {
      fontFamily: fonts.display,
      fontSize: 16,
      color: colors.amber,
      letterSpacing: 1,
    },
    activeBannerSub: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.subtext,
      marginTop: 3,
    },
    resumeBtn: {
      backgroundColor: colors.amber,
      borderRadius: radius.sm,
      paddingHorizontal: 14,
      paddingVertical: 8,
      ...Platform.select({
        ios: {
          shadowColor: colors.amber,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
        },
        default: {},
      }),
    },
    resumeBtnText: {
      fontFamily: fonts.bodySemi,
      fontSize: 12,
      color: "#0A0A0A",
      letterSpacing: 1,
    },
  });
}
