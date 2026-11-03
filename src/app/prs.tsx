import { useCallback, useEffect, useMemo, useState } from "react";
import { usePullToRefresh } from "../hooks/usePullToRefresh";
import { refreshRecordsScreen } from "../utils/screenRefresh";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import VolumeTrendCard from "../components/records/VolumeTrendCard";
import WeighInSheet from "../components/records/WeighInSheet";
import WeightTrendCard from "../components/records/WeightTrendCard";
import { formatDate } from "../constants/storage";
import { ColorScheme, fonts } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useTabBarInset } from "../hooks/useTabBarInset";
import { useProfileStore } from "../store/profileStore";
import { useWeightLogStore } from "../store/weightLogStore";
import { useWorkoutStore } from "../store/workoutStore";
import { toLocalDayKey } from "../utils/homeWeek";
import {
  formatPRPrimary,
  formatPRSecondary,
  rankedPersonalRecords,
} from "../utils/prCalculations";
import { buildWeeklyVolume } from "../utils/weeklyVolume";
import { kgToDisplay, weightToKg } from "../utils/weightLog";

export default function PRsScreen() {
  const { sessions } = useWorkoutStore();
  const profile = useProfileStore((state) => state.profile);
  const updateProfile = useProfileStore((state) => state.updateProfile);
  const {
    entries: weighIns,
    loaded: weighInsLoaded,
    loadWeightLog,
    seedFromProfile,
    upsertWeighIn,
  } = useWeightLogStore();
  const { colors } = useTheme();
  const tabBarInset = useTabBarInset();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [weighInOpen, setWeighInOpen] = useState(false);

  const entries = rankedPersonalRecords(sessions);
  const weeks = useMemo(() => buildWeeklyVolume(sessions), [sessions]);
  const unit = profile?.weightUnit ?? "kg";
  const latestWeighIn = weighIns[weighIns.length - 1];
  const initialWeight = latestWeighIn
    ? String(kgToDisplay(latestWeighIn.weightKg, unit))
    : (profile?.weight ?? "");

  useEffect(() => {
    if (weighInsLoaded) return;
    void loadWeightLog();
  }, [weighInsLoaded, loadWeightLog]);

  useEffect(() => {
    if (!weighInsLoaded) return;
    void seedFromProfile(profile);
  }, [weighInsLoaded, profile, seedFromProfile]);

  const onPullRefresh = useCallback(() => refreshRecordsScreen(), []);
  const { refreshControl } = usePullToRefresh(onPullRefresh);

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <Text style={s.title}>RECORDS</Text>
        <Text style={s.sub}>
          {entries.length} LIFT{entries.length !== 1 ? "S" : ""} TRACKED
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: tabBarInset }]}
        refreshControl={refreshControl}
        testID="records-scroll"
      >
        <VolumeTrendCard weeks={weeks} />
        <WeightTrendCard
          entries={weighIns}
          unit={unit}
          bodyGoal={profile?.bodyGoal ?? ""}
          bodyGoalDate={profile?.bodyGoalDate ?? ""}
          onLogPress={() => setWeighInOpen(true)}
        />

        {entries.length === 0 ? (
          <View style={s.liftsEmpty} testID="records-lifts-empty">
            <Text style={s.emptyTitle}>NO PRs YET</Text>
            <Text style={s.emptySub}>Log sessions to see your records here</Text>
          </View>
        ) : (
          entries.map(([name, pr]) => {
            const secondary = formatPRSecondary(name, pr);
            return (
              <TouchableOpacity
                key={name}
                style={s.card}
                onPress={() =>
                  router.push({ pathname: "/pr-history", params: { name } })
                }
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`${name} record history`}
                testID={`pr-row-${name}`}
              >
                <View style={s.cardLeft}>
                  <Text style={s.exName}>{name}</Text>
                  <Text style={s.prDate}>{formatDate(pr.date)}</Text>
                </View>
                <View style={s.cardRight}>
                  <Text style={s.prWeight}>{formatPRPrimary(name, pr)}</Text>
                  {secondary ? <Text style={s.prReps}>{secondary}</Text> : null}
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={colors.muted}
                />
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <WeighInSheet
        visible={weighInOpen}
        unit={unit}
        initialWeight={initialWeight}
        onClose={() => setWeighInOpen(false)}
        onSave={(weight) => {
          const weightKg = weightToKg(weight, unit);
          void upsertWeighIn(toLocalDayKey(new Date()), weightKg);
          if (profile) {
            void updateProfile({ weight: String(kgToDisplay(weightKg, unit)) });
          }
          setWeighInOpen(false);
        }}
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
    liftsEmpty: {
      paddingVertical: 36,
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
    },
    header: {
      padding: 20,
      paddingBottom: 8,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 36,
      color: colors.text,
      letterSpacing: 2,
      lineHeight: 38,
    },
    sub: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.muted,
      letterSpacing: 2,
      marginTop: 4,
    },
    scroll: {
      padding: 20,
      paddingTop: 10,
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      padding: 14,
      marginBottom: 8,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 8,
    },
    cardLeft: {
      flex: 1,
    },
    exName: {
      fontFamily: fonts.bodyMedium,
      fontSize: 14,
      color: colors.text,
    },
    prDate: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.muted,
      marginTop: 4,
    },
    cardRight: {
      alignItems: "flex-end",
    },
    prWeight: {
      fontFamily: fonts.mono,
      fontSize: 24,
      color: colors.amber,
      fontWeight: "600",
      lineHeight: 26,
    },
    prReps: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.muted,
      marginTop: 3,
    },
  });
}
