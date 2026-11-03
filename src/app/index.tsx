import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { formatDate, SESSION_DATE_FORMAT } from "../constants/storage";
import { useWorkoutStore } from "../store/workoutStore";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useTheme } from "../context/ThemeContext";
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePullToRefresh } from "../hooks/usePullToRefresh";
import { refreshHomeScreen } from "../utils/screenRefresh";
import { useToday } from "../hooks/useToday";
import { useTabBarInset } from "../hooks/useTabBarInset";
import { WorkoutSet } from "../types";
import EmptyTodayPlanCard from "../components/EmptyTodayPlanCard";
import TodayPlanHeroCard from "../components/TodayPlanHeroCard";
import WeekProgressCard from "../components/WeekProgressCard";
import GetStartedTimeline, {
  GetStartedStepId,
} from "../components/GetStartedTimeline";
import HomeQuoteCard from "../components/HomeQuoteCard";
import QuickStartSessions from "../components/QuickStartSessions";
import SignupNudgeCard from "../components/SignupNudgeCard";
import PrimaryButton from "../components/PrimaryButton";
import ExerciseTag, { ExerciseTagRow } from "../components/ExerciseTag";
import { AUTH_ROUTES } from "../constants/auth";
import { useProfileStore } from "../store/profileStore";
import { pluralize } from "../utils/text";
import { isDoneForToday, isSameCalendarDay } from "../utils/todayWorkout";
import {
  formatDaySummary,
  getCalendarDayKey,
  getDayWorkoutSummary,
} from "../utils/sessionHistory";
import { formatDuration } from "../utils/formatDuration";
import { beginSession } from "../utils/beginSession";
import { getCurrentStreak } from "../utils/streak";
import { buildWeekProgress, formatStreakChip } from "../utils/homeWeek";
import { isDayConfigured } from "../data/exerciseTypes";
import {
  selectHomeQuote,
  shouldShowHomeQuoteCard,
} from "../utils/homeQuote";
import {
  EMPTY_SIGNUP_NUDGE,
  loadSignupNudgeState,
  markSignupNudgeDismissed,
  markSignupNudgeShown,
  shouldShowSignupNudge,
  type SignupNudgeState,
} from "../utils/signupNudge";

export default function HomeScreen() {
  const today = useToday();
  const tabBarInset = useTabBarInset();
  const {
    sessions,
    activeSession,
    resumeSessionTimer,
    openSessionSheet,
    weeklySchedule,
    libraryExercises,
    finishedForTodayDate,
  } = useWorkoutStore();
  const isSignedIn = useProfileStore((state) => state.isSignedIn);
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [nudgeState, setNudgeState] =
    useState<SignupNudgeState>(EMPTY_SIGNUP_NUDGE);
  const [nudgeLoaded, setNudgeLoaded] = useState(false);
  const [nudgeVisible, setNudgeVisible] = useState(false);
  const hasLibrary = libraryExercises.length > 0;
  const hasSchedule = useMemo(
    () => Object.values(weeklySchedule).some((day) => isDayConfigured(day)),
    [weeklySchedule],
  );

  const todayPlan = weeklySchedule[today];
  const hasTodayPlan = Boolean(todayPlan);
  const showEmptyOnboarding = !hasTodayPlan && !activeSession;
  const showQuoteCard = shouldShowHomeQuoteCard(sessions);
  const doneForToday = isDoneForToday(
    todayPlan,
    sessions,
    finishedForTodayDate,
  );

  const weekProgress = useMemo(() => buildWeekProgress(sessions), [sessions]);
  const streakDays = useMemo(() => getCurrentStreak(sessions), [sessions]);
  const streakChip = formatStreakChip(streakDays);

  const showSignupNudge = nudgeLoaded && nudgeVisible && !isSignedIn;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const state = await loadSignupNudgeState();
      if (cancelled) return;
      setNudgeState(state);
      const eligible = shouldShowSignupNudge({
        isSignedIn: useProfileStore.getState().isSignedIn,
        sessionCount: useWorkoutStore.getState().sessions.length,
        state,
      });
      if (eligible) {
        setNudgeVisible(true);
        const next = await markSignupNudgeShown();
        if (!cancelled) setNudgeState(next);
      }
      setNudgeLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (isSignedIn) setNudgeVisible(false);
  }, [isSignedIn]);

  const homeQuote = useMemo(
    () =>
      selectHomeQuote({
        sessions,
        activeSession,
        todayPlan,
        finishedForTodayDate,
      }),
    [sessions, activeSession, todayPlan, finishedForTodayDate],
  );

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

  const handleStartWithPlan = async () => {
    if (!todayPlan || todayPlan.type === "rest") return;
    const exercises = todayPlan.exercises.map((ex) => ({
      name: ex.name,
      sets: [] as WorkoutSet[],
    }));
    await beginSession(exercises);
  };

  const handleStartBlank = async () => {
    await beginSession();
  };

  const handleLogAnotherWorkout = async () => {
    if (!hasLibrary) return;
    await beginSession();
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

  const onPullRefresh = useCallback(() => refreshHomeScreen(), []);
  const { refreshControl } = usePullToRefresh(onPullRefresh);

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: tabBarInset }]}
        refreshControl={refreshControl}
        testID="home-scroll"
      >
        <View style={s.header}>
          <Text style={s.date} testID="home-date">
            {formatDate()}
          </Text>

          <View style={s.streakChip} testID="home-streak-chip">
            <Text style={s.streakEmoji}>🔥</Text>
            <Text style={s.streakValue}>{streakChip}</Text>
          </View>
        </View>

        {showQuoteCard ? (
          <HomeQuoteCard
            title={homeQuote.title}
            subtitle={homeQuote.subtitle}
          />
        ) : null}

        {showSignupNudge ? (
          <SignupNudgeCard
            onSignUp={() => {
              setNudgeVisible(false);
              router.push(AUTH_ROUTES.signup);
            }}
            onDismiss={() => {
              setNudgeVisible(false);
              void markSignupNudgeDismissed().then(setNudgeState);
            }}
          />
        ) : null}

        <QuickStartSessions />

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
            <PrimaryButton
              label="RESUME →"
              onPress={() => {
                resumeSessionTimer();
                openSessionSheet();
              }}
              fullWidth={false}
              compact
            />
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
      alignItems: "center",
      marginBottom: spacing.sectionGap,
    },
    date: {
      flex: 1,
      paddingRight: 12,
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.subtext,
      letterSpacing: 2,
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
  });
}
