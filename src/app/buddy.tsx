import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BuddyActiveView from "../components/buddy/BuddyActiveView";
import BuddyDeclinedToast from "../components/buddy/BuddyDeclinedToast";
import BuddyEmptyState from "../components/buddy/BuddyEmptyState";
import BuddyInviteSheet, {
  BuddyInviteMode,
} from "../components/buddy/BuddyInviteSheet";
import BuddyRequestCard from "../components/buddy/BuddyRequestCard";
import { ColorScheme, fonts } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useTabBarInset } from "../hooks/useTabBarInset";
import { useBuddyStore } from "../store/buddyStore";
import { useProfileStore } from "../store/profileStore";
import type { BuddyPerson } from "../types/buddy";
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
  const status = useBuddyStore((state) => state.status);
  const person = useBuddyStore((state) => state.person);
  const declinedNotice = useBuddyStore((state) => state.declinedNotice);
  const sendInvite = useBuddyStore((state) => state.sendInvite);
  const receiveInvite = useBuddyStore((state) => state.receiveInvite);
  const cancelInvite = useBuddyStore((state) => state.cancelInvite);
  const acceptInvite = useBuddyStore((state) => state.acceptInvite);
  const declineInvite = useBuddyStore((state) => state.declineInvite);
  const dismissDeclinedNotice = useBuddyStore(
    (state) => state.dismissDeclinedNotice,
  );
  const [sheetMode, setSheetMode] = useState<BuddyInviteMode | null>(null);

  const openSheet = (mode: BuddyInviteMode) => {
    if (!promptSignIn(SIGN_IN_TO_INVITE_BUDDY)) return;
    setSheetMode(mode);
  };

  const handleSelectPerson = (selected: BuddyPerson) => {
    const started = selected.invitedYou
      ? receiveInvite(selected)
      : sendInvite(selected);
    if (started) setSheetMode(null);
  };

  return (
    <SafeAreaView style={s.safe} edges={["top"]} testID="buddy-screen">
      <Text style={s.header}>{HEADERS[status]}</Text>

      {status === "none" ? (
        <View style={s.emptyWrap}>
          <BuddyEmptyState
            onInvite={() => openSheet("email")}
            onSearch={() => openSheet("search")}
          />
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
        <BuddyActiveView person={person} tabBarInset={tabBarInset} />
      ) : person && (status === "outgoing" || status === "incoming") ? (
        <ScrollView
          contentContainerStyle={[s.scroll, { paddingBottom: tabBarInset }]}
        >
          <BuddyRequestCard
            person={person}
            status={status}
            onCancel={cancelInvite}
            onAccept={acceptInvite}
            onDecline={declineInvite}
          />
        </ScrollView>
      ) : null}

      <BuddyInviteSheet
        visible={sheetMode != null}
        mode={sheetMode ?? "email"}
        currentUser={profile}
        onClose={() => setSheetMode(null)}
        onSelectPerson={handleSelectPerson}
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
