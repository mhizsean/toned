import "../notifications/silenceExpoGoPush";
import { Tabs, router } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, View, StyleSheet } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { useFonts, BebasNeue_400Regular } from "@expo-google-fonts/bebas-neue";
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
} from "@expo-google-fonts/dm-sans";
import {
  IBMPlexMono_400Regular,
  IBMPlexMono_500Medium,
  IBMPlexMono_700Bold,
} from "@expo-google-fonts/ibm-plex-mono";
import { fonts } from "../constants/theme";
import { useWorkoutStore } from "../store/workoutStore";
import { useSessionTemplateStore } from "../store/sessionTemplateStore";
import { useBuddyStore } from "../store/buddyStore";
import { useProfileStore } from "../store/profileStore";
import { restoreSession } from "../api/auth";
import { getRefreshToken } from "../api/tokenStorage";
import {
  pullSignedInCloudData,
  syncLocalProfileFromMe,
} from "../utils/sessionHydration";
import { ensureRemoteCatalogue } from "../utils/exerciseCatalogue";
import { Ionicons } from "@expo/vector-icons";
import { ThemeProvider, useTheme } from "../context/ThemeContext";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { TAB_BAR_HEIGHT } from "../constants/tabBar";
import PreloadScreen, {
  PRELOAD_DURATION_MS,
} from "../components/PreloadScreen";
import WelcomeScreen from "../components/WelcomeScreen";
import GetStartedTour from "../components/GetStartedTour";
import ActiveSessionOverlay from "../components/ActiveSessionOverlay";
import NotificationController from "../notifications/NotificationController";
import {
  markWelcomeSeen,
  shouldShowWelcome,
  WelcomeRoute,
} from "../utils/welcome";
import {
  markGetStartedTourSeen,
  shouldShowGetStartedTour,
} from "../utils/getStartedTour";
import type { GetStartedTourRoute } from "../content/getStartedTour";

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({
  duration: 400,
  fade: true,
});

function AppLayout() {
  const [fontsLoaded] = useFonts({
    BebasNeue_400Regular,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    IBMPlexMono_400Regular,
    IBMPlexMono_500Medium,
    IBMPlexMono_700Bold,
  });
  const [preloadDone, setPreloadDone] = useState(false);
  const [welcomeChecked, setWelcomeChecked] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [pendingRoute, setPendingRoute] = useState<
    WelcomeRoute | GetStartedTourRoute | null
  >(null);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarBottomInset = Math.max(insets.bottom, 12);
  const loadSessions = useWorkoutStore((state) => state.loadSessions);
  const loadActiveSession = useWorkoutStore((state) => state.loadActiveSession);
  const loadFinishedForToday = useWorkoutStore(
    (state) => state.loadFinishedForToday,
  );
  const loadLibrary = useWorkoutStore((state) => state.loadLibrary);
  const loadCustomExercises = useWorkoutStore(
    (state) => state.loadCustomExercises,
  );
  const loadSchedule = useWorkoutStore((state) => state.loadSchedule);
  const loadTemplates = useSessionTemplateStore((state) => state.loadTemplates);
  const loadProfile = useProfileStore((state) => state.loadProfile);
  const signInLocal = useProfileStore((state) => state.signIn);
  const signOutLocal = useProfileStore((state) => state.signOut);
  const isSignedIn = useProfileStore((state) => state.isSignedIn);
  const unseenNudgeCount = useBuddyStore((state) => state.unseenNudgeCount);
  const refreshBuddy = useBuddyStore((state) => state.refresh);

  useEffect(() => {
    if (!fontsLoaded) return;

    SplashScreen.hideAsync();

    void (async () => {
      const results = await Promise.all([
        loadCustomExercises(),
        loadLibrary(),
        loadSchedule(),
        loadTemplates(),
        loadSessions(),
        loadProfile(),
        (async () => {
          const refreshToken = await getRefreshToken();
          if (!refreshToken) return;
          const restored = await restoreSession();
          if (restored.status === "unauthorized") {
            await signOutLocal();
            return;
          }
          if (restored.status !== "ok") {
            // none / unavailable: keep the persisted local session
            return;
          }

          const session = restored.session;
          const hydrated = await syncLocalProfileFromMe(
            session.user?.email ?? undefined,
          );
          if (hydrated.status === "unauthorized") {
            return;
          }
          if (hydrated.status === "unavailable" && session.user?.email) {
            await signInLocal({
              email: session.user.email,
              id: session.user.id,
            });
          }
          if (useProfileStore.getState().isSignedIn) {
            void pullSignedInCloudData();
            void refreshBuddy();
          }
        })(),
        shouldShowWelcome(),
        shouldShowGetStartedTour(),
      ] as const);

      await loadActiveSession();
      await loadFinishedForToday();

      void ensureRemoteCatalogue();
      void useProfileStore.getState().loadAvatars();

      const needsWelcome = results[7];
      const needsTour = results[8];
      setShowWelcome(needsWelcome);
      setShowTour(!needsWelcome && needsTour);
      setWelcomeChecked(true);
    })();

    const timer = setTimeout(() => {
      setPreloadDone(true);
    }, PRELOAD_DURATION_MS);

    return () => clearTimeout(timer);
  }, [fontsLoaded]);

  useEffect(() => {
    if (showWelcome || showTour || !pendingRoute) return;
    router.replace(pendingRoute);
    setPendingRoute(null);
  }, [showWelcome, showTour, pendingRoute]);

  useEffect(() => {
    if (!isSignedIn) {
      useBuddyStore.getState().reset();
      return;
    }
    void refreshBuddy();
  }, [isSignedIn, refreshBuddy]);

  const handleWelcomeContinue = async (route: WelcomeRoute) => {
    await markWelcomeSeen();
    const needsTour = await shouldShowGetStartedTour();
    setPendingRoute(route);
    if (needsTour) setShowTour(true);
    setShowWelcome(false);
  };

  const handleTourFinish = async (route?: GetStartedTourRoute) => {
    await markGetStartedTourSeen();
    setShowTour(false);
    if (route) {
      setPendingRoute(route);
      return;
    }
    setPendingRoute((current) => current ?? "/");
  };

  if (!fontsLoaded || !preloadDone || !welcomeChecked) {
    return fontsLoaded ? <PreloadScreen /> : null;
  }

  if (showWelcome) {
    return <WelcomeScreen onContinue={handleWelcomeContinue} />;
  }

  if (showTour) {
    return <GetStartedTour onFinish={handleTourFinish} />;
  }

  const tabBarShadow = Platform.select({
    ios: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.14,
      shadowRadius: 12,
    },
    android: {
      elevation: 10,
    },
    default: {},
  });

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Tabs
        backBehavior="history"
        screenOptions={{
          headerShown: false,
          tabBarPosition: "bottom",
          sceneStyle: {
            backgroundColor: "transparent",
          },
          tabBarBackground: () => (
            <View
              style={[
                styles.tabBarPill,
                {
                  backgroundColor: colors.background,
                  borderWidth: 1,
                  borderColor: colors.border,
                },
                tabBarShadow,
              ]}
            />
          ),
          tabBarStyle: {
            position: "absolute",
            left: 16,
            right: 16,
            bottom: tabBarBottomInset,
            height: TAB_BAR_HEIGHT,
            paddingTop: 10,
            paddingBottom: 10,
            backgroundColor: "transparent",
            borderTopWidth: 0,
            borderRadius: 28,
            marginHorizontal: 16,
            elevation: 0,
            shadowOpacity: 0,
          },
          tabBarItemStyle: {
            paddingVertical: 2,
          },
          tabBarActiveTintColor: colors.amber,
          tabBarInactiveTintColor: colors.subtext,
          tabBarLabelStyle: {
            fontFamily: fonts.bodySemi,
            fontSize: 9,
            letterSpacing: 0.5,
            marginTop: 2,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "HOME",
            tabBarButtonTestID: "tab-home",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="home" color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="plan"
          options={{
            title: "PLAN",
            tabBarButtonTestID: "tab-plan",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="calendar-outline" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="sessions"
          options={{
            title: "SESSIONS",
            tabBarButtonTestID: "tab-sessions",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="flash-outline" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="history"
          options={{
            href: null,
            title: "HISTORY",
          }}
        />
        <Tabs.Screen
          name="prs"
          options={{
            href: null,
            title: "RECORDS",
          }}
        />
        <Tabs.Screen
          name="pr-history"
          options={{
            href: null,
            tabBarStyle: { display: "none" },
          }}
        />
        <Tabs.Screen
          name="buddy"
          options={{
            title: "BUDDY",
            tabBarButtonTestID: "tab-buddy",
            tabBarBadge: unseenNudgeCount > 0 ? unseenNudgeCount : undefined,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="people-outline" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="session"
          options={{
            href: null,
            tabBarStyle: { display: "none" },
          }}
        />

        <Tabs.Screen
          name="session-template"
          options={{
            href: null,
            tabBarStyle: { display: "none" },
          }}
        />
        <Tabs.Screen
          name="edit-session-template"
          options={{
            href: null,
            tabBarStyle: { display: "none" },
          }}
        />

        <Tabs.Screen
          name="day-setup"
          options={{
            href: null,
            tabBarStyle: { display: "none" },
          }}
        />

        <Tabs.Screen
          name="notification-settings"
          options={{
            href: null,
            tabBarStyle: { display: "none" },
          }}
        />
        <Tabs.Screen
          name="how-to-use"
          options={{
            href: null,
            tabBarStyle: { display: "none" },
          }}
        />
        <Tabs.Screen
          name="get-started"
          options={{
            href: null,
            tabBarStyle: { display: "none" },
          }}
        />
        <Tabs.Screen
          name="support"
          options={{
            href: null,
            tabBarStyle: { display: "none" },
          }}
        />
        <Tabs.Screen
          name="about"
          options={{
            href: null,
            tabBarStyle: { display: "none" },
          }}
        />
        <Tabs.Screen
          name="privacy"
          options={{
            href: null,
            tabBarStyle: { display: "none" },
          }}
        />
        <Tabs.Screen
          name="auth"
          options={{
            href: null,
            tabBarStyle: { display: "none" },
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            href: null,
            tabBarStyle: { display: "none" },
          }}
        />

        <Tabs.Screen
          name="settings"
          options={{
            title: "SETTINGS",
            tabBarButtonTestID: "tab-settings",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="settings-outline" size={size} color={color} />
            ),
          }}
        />
      </Tabs>
      <NotificationController />
      <ActiveSessionOverlay />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  tabBarPill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 28,
  },
});

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppLayout />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
