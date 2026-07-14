import { useMemo } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from "react-native";
import Constants from "expo-constants";
import { SafeAreaView } from "react-native-safe-area-context";
import { fonts } from "../constants/theme";
import { useWorkoutStore } from "../store/workoutStore";
import { formatStreakDisplay, getCurrentStreak } from "../utils/streak";
import { getWelcomeCta, hasWorkoutSetup, WelcomeRoute } from "../utils/welcome";

type Props = {
  onContinue: (route: WelcomeRoute) => void;
};

export default function WelcomeScreen({ onContinue }: Props) {
  const sessions = useWorkoutStore((state) => state.sessions);
  const weeklySchedule = useWorkoutStore((state) => state.weeklySchedule);
  const appVersion = Constants.expoConfig?.version ?? "—";

  const streak = useMemo(() => getCurrentStreak(sessions), [sessions]);
  const streakDisplay = useMemo(() => formatStreakDisplay(streak), [streak]);
  const hasSetup = useMemo(
    () => hasWorkoutSetup(weeklySchedule, sessions),
    [weeklySchedule, sessions],
  );
  const cta = useMemo(() => getWelcomeCta(hasSetup), [hasSetup]);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.container} testID="welcome-screen">
        <View style={styles.brandBlock}>
          <Image
            source={require("../../assets/logo.png")}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Toned logo"
          />
          <Text style={styles.brand}>TONED</Text>
          <Text style={styles.tagline}>YOUR BODY · YOUR DATA · YOUR PLAN</Text>
        </View>

        <View style={styles.streakPill} testID="welcome-streak">
          <Text style={styles.streakEmoji}>🔥</Text>
          <Text style={styles.streakLabel}>{streakDisplay.label}</Text>
          {streakDisplay.detail ? (
            <Text style={styles.streakDetail}>{streakDisplay.detail}</Text>
          ) : null}
        </View>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.cta}
            activeOpacity={0.85}
            onPress={() => onContinue(cta.route)}
            testID={
              cta.route === "/plan" ? "welcome-enter-plan" : "welcome-get-toned"
            }
          >
            <Text style={styles.ctaLabel}>{cta.label}</Text>
          </TouchableOpacity>

          <Text style={styles.meta}>
            v{appVersion} · Account creation optional
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#000000",
  },
  container: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: "space-between",
    paddingTop: 48,
    paddingBottom: 12,
  },
  brandBlock: {
    alignItems: "center",
    marginTop: 24,
  },
  logo: {
    width: 300,
    height: 300,
  },
  brand: {
    marginTop: -70,
    fontFamily: fonts.display,
    fontSize: 52,
    lineHeight: 52,
    letterSpacing: 6,
    color: "#FFFFFF",
    textAlign: "center",
  },
  tagline: {
    marginTop: 16,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 2.4,
    color: "#8A8A8A",
    textAlign: "center",
  },
  streakPill: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.55)",
    backgroundColor: "rgba(245, 158, 11, 0.08)",
  },
  streakEmoji: {
    fontSize: 14,
  },
  streakLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    letterSpacing: 1.2,
    color: "#F59E0B",
  },
  streakDetail: {
    fontFamily: fonts.body,
    fontSize: 12,
    letterSpacing: 0.6,
    color: "#D97706",
  },
  footer: {
    alignItems: "center",
    gap: 20,
    paddingBottom: 8,
  },
  cta: {
    alignSelf: "stretch",
    backgroundColor: "#F59E0B",
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#F59E0B",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.45,
        shadowRadius: 18,
      },
      android: {
        elevation: 8,
      },
      default: {},
    }),
  },
  ctaLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
    letterSpacing: 1.6,
    color: "#0A0A0A",
  },
  meta: {
    fontFamily: fonts.body,
    fontSize: 11,
    letterSpacing: 0.4,
    color: "#555555",
    textAlign: "center",
  },
});
