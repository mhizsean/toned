import { useCallback, useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { usePullToRefresh } from "../hooks/usePullToRefresh";
import { refreshHistoryScreen } from "../utils/screenRefresh";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import SettingsStackHeader from "../components/SettingsStackHeader";
import { formatDate } from "../constants/storage";
import { ColorScheme, fonts } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useTabBarInset } from "../hooks/useTabBarInset";
import { useWorkoutStore } from "../store/workoutStore";
import { goBack } from "../utils/navigation";
import { formatPRSet, prHistoryForExercise } from "../utils/prCalculations";

export default function PRHistoryScreen() {
  const { name } = useLocalSearchParams<{ name?: string | string[] }>();
  const exerciseName = Array.isArray(name) ? name[0] : name;
  const { sessions } = useWorkoutStore();
  const { colors } = useTheme();
  const tabBarInset = useTabBarInset();
  const s = useMemo(() => createStyles(colors), [colors]);
  const history = useMemo(
    () =>
      exerciseName ? prHistoryForExercise(sessions, exerciseName) : [],
    [sessions, exerciseName],
  );
  const newestFirst = [...history].reverse();
  const onPullRefresh = useCallback(() => refreshHistoryScreen(), []);
  const { refreshControl } = usePullToRefresh(onPullRefresh);

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <SettingsStackHeader
        title="PR HISTORY"
        subtitle={exerciseName ? exerciseName.toUpperCase() : "LIFT"}
        onBack={() => goBack("/prs")}
      />

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: tabBarInset }]}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        testID="pr-history-scroll"
      >
        {!exerciseName || newestFirst.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>NO HISTORY</Text>
            <Text style={s.emptySub}>
              Log this lift to rebuild when the record moved
            </Text>
          </View>
        ) : (
          newestFirst.map((pr, index) => {
            const previous = newestFirst[index + 1];
            return (
              <View
                key={`${pr.date}-${pr.weight}-${pr.reps}-${index}`}
                style={s.card}
                testID={`pr-history-row-${index}`}
              >
                <Text style={s.date}>{formatDate(pr.date)}</Text>
                <Text style={s.value}>
                  {formatPRSet(exerciseName, pr)}
                </Text>
                {previous ? (
                  <Text style={s.from}>
                    from {formatPRSet(exerciseName, previous)}
                  </Text>
                ) : (
                  <Text style={s.from}>first record</Text>
                )}
              </View>
            );
          })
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
      padding: 20,
      paddingTop: 10,
    },
    empty: {
      paddingVertical: 48,
      alignItems: "center",
    },
    emptyTitle: {
      fontFamily: fonts.display,
      fontSize: 28,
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
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      padding: 14,
      marginBottom: 8,
    },
    date: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.muted,
      letterSpacing: 1,
    },
    value: {
      fontFamily: fonts.mono,
      fontSize: 22,
      fontWeight: "600",
      color: colors.amber,
      marginTop: 6,
    },
    from: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.subtext,
      marginTop: 6,
    },
  });
}
