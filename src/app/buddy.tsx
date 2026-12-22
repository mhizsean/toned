import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { usePullToRefresh } from "../hooks/usePullToRefresh";
import { refreshBuddyScreen } from "../utils/screenRefresh";
import { useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import type { BuddyInviteTarget } from "../api/buddy";
import { getErrorMessage } from "../api/errors";
import BuddyActiveView from "../components/buddy/BuddyActiveView";
import BuddyDeclinedToast from "../components/buddy/BuddyDeclinedToast";
import BuddyEmptyState from "../components/buddy/BuddyEmptyState";
import BuddyLoadError from "../components/buddy/BuddyLoadError";
import BuddyInviteSheet, {
  BuddyInviteMode,
} from "../components/buddy/BuddyInviteSheet";
import BuddyRequestCard from "../components/buddy/BuddyRequestCard";
import { ColorScheme, fonts } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useTabBarInset } from "../hooks/useTabBarInset";
import { useBuddyStore } from "../store/buddyStore";
import { useProfileStore } from "../store/profileStore";
import { SIGN_IN_TO_INVITE_BUDDY, promptSignIn } from "../utils/alerts";

const HEADERS: Record<string, string> = {
  none: "FIND A WORKOUT BUDDY",
  outgoing: "BUDDY REQUEST PENDING",
  incoming: "BUDDY INVITE",
  active: "YOUR BUDDY",
};

export default function BuddyScreen() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const tabBarInset = useTabBarInset();
  const profile = useProfileStore((state) => state.profile);
  const isSignedIn = useProfileStore((state) => state.isSignedIn);
  const status = useBuddyStore((state) => state.status);
  const person = useBuddyStore((state) => state.person);
  const declinedNotice = useBuddyStore((state) => state.declinedNotice);
  const loaded = useBuddyStore((state) => state.loaded);
  const loadFailed = useBuddyStore((state) => state.loadFailed);
  const loadError = useBuddyStore((state) => state.loadError);
  const refresh = useBuddyStore((state) => state.refresh);
  const invite = useBuddyStore((state) => state.invite);
  const cancelInvite = useBuddyStore((state) => state.cancelInvite);
  const acceptInvite = useBuddyStore((state) => state.acceptInvite);
  const declineInvite = useBuddyStore((state) => state.declineInvite);
  const dismissDeclinedNotice = useBuddyStore(
    (state) => state.dismissDeclinedNotice,
  );
  const reset = useBuddyStore((state) => state.reset);
  const markNudgesSeen = useBuddyStore((state) => state.markNudgesSeen);
  const [sheetMode, setSheetMode] = useState<BuddyInviteMode | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!isSignedIn) {
        reset();
        return;
      }
      void refresh().then(() => {
        void markNudgesSeen();
      });
    }, [isSignedIn, markNudgesSeen, refresh, reset]),
  );

  const openSheet = (mode: BuddyInviteMode) => {
    if (!promptSignIn(SIGN_IN_TO_INVITE_BUDDY)) return;
    setSheetMode(mode);
  };

  const handleInvite = async (target: BuddyInviteTarget) => {
    const started = await invite(target);
    if (started) setSheetMode(null);
  };

  const runInviteAction = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (error) {
      Alert.alert("Couldn't update invite", getErrorMessage(error, "Please try again."));
    }
  };

  const showLoading = isSignedIn && !loaded;
  const showLoadError = isSignedIn && loaded && loadFailed && status === "none";
  const onPullRefresh = useCallback(() => refreshBuddyScreen(), []);
  const { refreshControl } = usePullToRefresh(onPullRefresh);
  const retryLoad = useCallback(() => {
    void refresh();
  }, [refresh]);

  return (
    <SafeAreaView style={s.safe} edges={["top"]} testID="buddy-screen">
      <Text style={s.header}>{showLoadError ? "BUDDY" : HEADERS[status]}</Text>

      {showLoading ? (
        <View style={s.loading} testID="buddy-loading">
          <ActivityIndicator color={colors.amber} />
        </View>
      ) : showLoadError ? (
        <ScrollView
          contentContainerStyle={[s.emptyScroll, s.scroll]}
          refreshControl={refreshControl}
          testID="buddy-error-scroll"
        >
          <BuddyLoadError
            message={loadError ?? "Check your connection and try again."}
            onRetry={retryLoad}
          />
        </ScrollView>
      ) : status === "none" ? (
        <View style={s.emptyWrap}>
          <ScrollView
            contentContainerStyle={[s.emptyScroll, s.scroll]}
            refreshControl={refreshControl}
            testID="buddy-empty-scroll"
          >
            <BuddyEmptyState
              onInvite={() => openSheet("email")}
              onSearch={() => openSheet("search")}
            />
          </ScrollView>
          {declinedNotice ? (
            <View style={[s.toastWrap, { bottom: tabBarInset + 8 }]}>
              <BuddyDeclinedToast
                onSendAnother={() => {
                  dismissDeclinedNotice();
                  openSheet("email");
                }}
              />
            </View>
          ) : null}
        </View>
      ) : person && status === "active" ? (
        <BuddyActiveView
          person={person}
          tabBarInset={tabBarInset}
          refreshControl={refreshControl}
        />
      ) : person && (status === "outgoing" || status === "incoming") ? (
        <ScrollView
          contentContainerStyle={[s.scroll, { paddingBottom: tabBarInset }]}
          refreshControl={refreshControl}
        >
          <BuddyRequestCard
            person={person}
            status={status}
            onCancel={() => void runInviteAction(cancelInvite)}
            onAccept={() => void runInviteAction(acceptInvite)}
            onDecline={() => void runInviteAction(declineInvite)}
          />
        </ScrollView>
      ) : null}

      <BuddyInviteSheet
        visible={sheetMode != null}
        mode={sheetMode ?? "email"}
        currentUser={profile}
        onClose={() => setSheetMode(null)}
        onInvite={handleInvite}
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
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 1.6,
      color: colors.muted,
      textAlign: "center",
      paddingTop: 8,
      paddingBottom: 4,
    },
    emptyWrap: {
      flex: 1,
    },
    emptyScroll: {
      flexGrow: 1,
    },
    loading: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    scroll: {
      paddingHorizontal: 20,
      paddingTop: 24,
    },
    toastWrap: {
      position: "absolute",
      left: 16,
      right: 16,
    },
  });
}
