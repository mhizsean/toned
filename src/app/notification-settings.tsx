import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { getPreferences } from "../api/preferences";
import { ColorScheme, fonts, radius } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useTabBarInset } from "../hooks/useTabBarInset";
import {
  DEFAULT_NOTIFICATION_PREFS,
  type NotificationKind,
  type NotificationPrefs,
} from "../notifications/constants";
import {
  applyCloudBuddyPrefs,
  getNotificationPrefs,
  getNotificationsMaster,
  setNotificationPref,
  setNotificationsMaster,
} from "../notifications/preferences";
import { clearBuddyPushToken, syncBuddyPushToken } from "../notifications/pushToken";
import { ensureNotificationPermission } from "../notifications/service";
import {
  BUDDY_NOTIFICATION_SETTING_ROWS,
  NOTIFICATION_SETTING_ROWS,
} from "../notifications/settingsRows";
import { cancelAllTonedNotifications } from "../notifications/sync";
import { useProfileStore } from "../store/profileStore";
import { goBack } from "../utils/navigation";

type PrefRow =
  | (typeof NOTIFICATION_SETTING_ROWS)[number]
  | (typeof BUDDY_NOTIFICATION_SETTING_ROWS)[number];

export default function NotificationSettingsScreen() {
  const { colors } = useTheme();
  const tabBarInset = useTabBarInset();
  const isSignedIn = useProfileStore((state) => state.isSignedIn);
  const s = useMemo(() => createStyles(colors), [colors]);
  const [prefs, setPrefs] = useState<NotificationPrefs>(
    DEFAULT_NOTIFICATION_PREFS,
  );
  const [master, setMaster] = useState(true);

  useEffect(() => {
    void (async () => {
      const [local, masterOn] = await Promise.all([
        getNotificationPrefs(),
        getNotificationsMaster(),
      ]);
      setPrefs(local);
      setMaster(masterOn);
      if (!isSignedIn) return;
      try {
        const cloud = await getPreferences();
        setPrefs(await applyCloudBuddyPrefs(cloud));
        if (typeof cloud.notifications_enabled === "boolean") {
          setMaster(cloud.notifications_enabled);
        }
      } catch {
        // keep local
      }
    })();
  }, [isSignedIn]);

  const handleMaster = (value: boolean) => {
    void (async () => {
      if (value) {
        const granted = await ensureNotificationPermission();
        if (!granted) {
          Alert.alert(
            "Notifications are off",
            "Enable notifications for Toned in your phone settings to get workout reminders.",
          );
          return;
        }
      }
      await setNotificationsMaster(value, { syncCloud: isSignedIn });
      setMaster(value);
      if (!value) {
        await cancelAllTonedNotifications();
        await clearBuddyPushToken();
        return;
      }
      if (isSignedIn) {
        await syncBuddyPushToken();
      }
    })();
  };

  const handleToggle = (kind: NotificationKind, value: boolean) => {
    void (async () => {
      if (value) {
        const granted = await ensureNotificationPermission();
        if (!granted) {
          Alert.alert(
            "Notifications are off",
            "Enable notifications for Toned in your phone settings to get workout reminders.",
          );
          return;
        }
      }
      const next = await setNotificationPref(kind, value, {
        syncCloud: isSignedIn,
      });
      setPrefs(next);
    })();
  };

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <TouchableOpacity
          onPress={() => goBack("/settings")}
          style={s.backBtn}
          accessibilityLabel="Go back"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <View style={s.headerText}>
          <Text style={s.title}>NOTIFICATIONS</Text>
          <Text style={s.sub}>ALERTS</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: tabBarInset }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.card} testID="settings-notify-all">
          <View style={s.row}>
            <View style={s.iconWrap}>
              <Ionicons
                name="notifications-outline"
                size={18}
                color={colors.subtext}
              />
            </View>
            <View style={s.rowLeft}>
              <Text style={s.rowTitle}>All notifications</Text>
              <Text style={s.rowSub}>
                Turn off every workout and buddy alert
              </Text>
            </View>
            <Switch
              value={master}
              onValueChange={handleMaster}
              testID="settings-notify-all-switch"
              trackColor={{ false: colors.border, true: colors.amber }}
              thumbColor={colors.surface}
            />
          </View>
        </View>

        <Text style={s.sectionLabel}>WORKOUT REMINDERS</Text>
        <View
          style={[s.card, !master && s.cardMuted]}
          testID="notification-settings-list"
        >
          {NOTIFICATION_SETTING_ROWS.map((row, index) => (
            <PrefSwitch
              key={row.kind}
              row={row}
              index={index}
              value={prefs[row.kind]}
              disabled={!master}
              onToggle={handleToggle}
              s={s}
              colors={colors}
            />
          ))}
        </View>

        <Text style={s.sectionLabel}>BUDDY</Text>
        <View
          style={[s.card, !master && s.cardMuted]}
          testID="notification-settings-buddy"
        >
          {BUDDY_NOTIFICATION_SETTING_ROWS.map((row, index) => (
            <PrefSwitch
              key={row.kind}
              row={row}
              index={index}
              value={prefs[row.kind]}
              disabled={!master}
              onToggle={handleToggle}
              s={s}
              colors={colors}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function PrefSwitch({
  row,
  index,
  value,
  disabled,
  onToggle,
  s,
  colors,
}: {
  row: PrefRow;
  index: number;
  value: boolean;
  disabled: boolean;
  onToggle: (kind: NotificationKind, value: boolean) => void;
  s: ReturnType<typeof createStyles>;
  colors: ColorScheme;
}) {
  return (
    <View>
      {index > 0 ? <View style={s.divider} /> : null}
      <View style={s.row} testID={row.testID}>
        <View style={s.iconWrap}>
          <Ionicons name={row.icon} size={18} color={colors.subtext} />
        </View>
        <View style={s.rowLeft}>
          <Text style={s.rowTitle}>{row.title}</Text>
          <Text style={s.rowSub}>{row.subtitle}</Text>
        </View>
        <Switch
          value={value}
          disabled={disabled}
          onValueChange={(next) => onToggle(row.kind, next)}
          testID={`${row.testID}-switch`}
          trackColor={{ false: colors.border, true: colors.amber }}
          thumbColor={colors.surface}
        />
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: "row",
      alignItems: "flex-start",
      paddingHorizontal: 12,
      paddingTop: 8,
      paddingBottom: 8,
      gap: 4,
    },
    backBtn: {
      padding: 8,
      marginTop: 2,
    },
    headerText: {
      flex: 1,
      paddingRight: 20,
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
    sectionLabel: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.muted,
      letterSpacing: 2,
      marginTop: 22,
      marginBottom: 8,
      marginLeft: 4,
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      overflow: "hidden",
    },
    cardMuted: {
      opacity: 0.45,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 14,
      paddingHorizontal: 14,
      gap: 12,
    },
    iconWrap: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.elevated,
      alignItems: "center",
      justifyContent: "center",
    },
    rowLeft: {
      flex: 1,
      marginRight: 8,
    },
    rowTitle: {
      fontFamily: fonts.bodyMedium,
      fontSize: 14,
      color: colors.text,
    },
    rowSub: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.muted,
      marginTop: 2,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginHorizontal: 16,
    },
  });
}
