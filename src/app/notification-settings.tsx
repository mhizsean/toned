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
import { useTheme } from "../context/ThemeContext";
import { ColorScheme, fonts, radius } from "../constants/theme";
import { useTabBarInset } from "../hooks/useTabBarInset";
import {
  DEFAULT_NOTIFICATION_PREFS,
  type NotificationKind,
  type NotificationPrefs,
} from "../notifications/constants";
import {
  getNotificationPrefs,
  setNotificationPref,
} from "../notifications/preferences";
import { ensureNotificationPermission } from "../notifications/service";
import { NOTIFICATION_SETTING_ROWS } from "../notifications/settingsRows";
import { cancelAllTonedNotifications } from "../notifications/sync";
import { goBack } from "../utils/navigation";

export default function NotificationSettingsScreen() {
  const { colors } = useTheme();
  const tabBarInset = useTabBarInset();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [prefs, setPrefs] = useState<NotificationPrefs>(
    DEFAULT_NOTIFICATION_PREFS,
  );

  useEffect(() => {
    void getNotificationPrefs().then(setPrefs);
  }, []);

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
      const next = await setNotificationPref(kind, value);
      setPrefs(next);
      if (!value && !Object.values(next).some(Boolean)) {
        await cancelAllTonedNotifications();
      }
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
          <Text style={s.sub}>WORKOUT REMINDERS</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: tabBarInset }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.card} testID="notification-settings-list">
          {NOTIFICATION_SETTING_ROWS.map((row, index) => (
            <View key={row.kind}>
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
                  value={prefs[row.kind]}
                  onValueChange={(value) => handleToggle(row.kind, value)}
                  testID={`${row.testID}-switch`}
                  trackColor={{ false: colors.border, true: colors.amber }}
                  thumbColor={colors.surface}
                />
              </View>
            </View>
          ))}
        </View>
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
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      overflow: "hidden",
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
