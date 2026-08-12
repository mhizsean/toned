import {
  View,
  Text,
  Switch,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
} from "react-native";
import { useMemo, useState, type ComponentProps, type ReactNode } from "react";
import Constants from "expo-constants";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { fonts, ColorScheme, radius } from "../constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTabBarInset } from "../hooks/useTabBarInset";
import { PRIVACY_POLICY_URL, SUPPORT_FORM_URL } from "../constants/links";
import { AUTH_ROUTES, PROFILE_ROUTES } from "../constants/auth";
import { useWorkoutStore } from "../store/workoutStore";
import { useSessionTemplateStore } from "../store/sessionTemplateStore";
import { useProfileStore } from "../store/profileStore";
import { displayNameFromEmail } from "../utils/profile";
import { confirmDestructive } from "../utils/alerts";
import PrimaryButton, {
  getPrimaryButtonLabelStyle,
} from "../components/PrimaryButton";
import ProfileAvatar from "../components/ProfileAvatar";

type IconName = ComponentProps<typeof Ionicons>["name"];

function SettingsRow({
  icon,
  title,
  subtitle,
  onPress,
  right,
  testID,
  colors,
  s,
  showDivider,
  destructive,
  iconColor,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  onPress?: () => void;
  right?: ReactNode;
  testID?: string;
  colors: ColorScheme;
  s: ReturnType<typeof createStyles>;
  showDivider?: boolean;
  destructive?: boolean;
  iconColor?: string;
}) {
  const content = (
    <>
      <View style={s.iconWrap}>
        <Ionicons name={icon} size={18} color={iconColor ?? colors.subtext} />
      </View>
      <View style={s.rowLeft}>
        <Text style={[s.rowTitle, destructive && { color: colors.destructive }]}>
          {title}
        </Text>
        <Text style={s.rowSub}>{subtitle}</Text>
      </View>
      {right ?? (
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      )}
    </>
  );

  return (
    <>
      {showDivider ? <View style={s.divider} /> : null}
      {onPress ? (
        <TouchableOpacity
          style={s.menuRow}
          onPress={onPress}
          testID={testID}
          activeOpacity={0.7}
        >
          {content}
        </TouchableOpacity>
      ) : (
        <View style={s.menuRow} testID={testID}>
          {content}
        </View>
      )}
    </>
  );
}

export default function SettingsScreen() {
  const { colors, isDark, toggleTheme } = useTheme();
  const tabBarInset = useTabBarInset();
  const s = useMemo(() => createStyles(colors), [colors]);
  const appVersion = Constants.expoConfig?.version ?? "—";
  const resetAllData = useWorkoutStore((state) => state.resetAllData);
  const resetAllTemplates = useSessionTemplateStore(
    (state) => state.resetAllTemplates,
  );
  const isSignedIn = useProfileStore((state) => state.isSignedIn);
  const profile = useProfileStore((state) => state.profile);
  const [resetting, setResetting] = useState(false);

  const openPrivacy = () => {
    const url = PRIVACY_POLICY_URL.trim();
    if (url) {
      Linking.openURL(url);
      return;
    }
    router.push("/privacy");
  };

  const openSupport = () => {
    const url = SUPPORT_FORM_URL.trim();
    if (url) {
      Linking.openURL(url);
      return;
    }
    Alert.alert("Support", "Support form coming soon.");
  };

  const handleResetAllData = () => {
    if (resetting) return;
    confirmDestructive({
      title: "Reset all data?",
      message:
        "This erases workouts, history, plans, saved exercises, and custom templates. Theme preference is kept. This cannot be undone.",
      confirmLabel: "Reset",
      onConfirm: () => {
        void (async () => {
          setResetting(true);
          try {
            await Promise.all([resetAllData(), resetAllTemplates()]);
          } finally {
            setResetting(false);
          }
        })();
      },
    });
  };

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <Text style={s.title}>SETTINGS</Text>
        <Text style={s.sub}>PREFERENCES & ACCOUNT</Text>
      </View>

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: tabBarInset }]}
        showsVerticalScrollIndicator={false}
      >
        {isSignedIn && profile ? (
          <TouchableOpacity
            style={[s.card, s.signedInCard]}
            onPress={() => router.push(PROFILE_ROUTES.profile)}
            testID="settings-account"
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
          >
            <ProfileAvatar
              name={profile.name}
              email={profile.email}
              testID="settings-profile-avatar"
            />
            <View style={s.accountText}>
              <Text style={s.accountTitle} numberOfLines={1}>
                {profile.name || displayNameFromEmail(profile.email)}
              </Text>
              <Text style={s.accountSub} numberOfLines={1}>
                {profile.email}
              </Text>
            </View>
            <Text style={s.editProfile}>Edit Profile →</Text>
          </TouchableOpacity>
        ) : (
          <View style={[s.card, s.accountCard]} testID="settings-account">
            <View style={s.accountTop}>
              <View style={s.avatar}>
                <Ionicons name="person" size={22} color={colors.blue} />
              </View>
              <View style={s.accountText}>
                <Text style={s.accountTitle}>Not signed in</Text>
                <Text style={s.accountSub}>Save and sync across devices</Text>
              </View>
            </View>
            <View style={s.authActions}>
              <PrimaryButton
                onPress={() => router.push(AUTH_ROUTES.signup)}
                testID="settings-sign-up"
                fullWidth={false}
                style={{ flex: 1 }}
                contentStyle={{
                  flexDirection: "row",
                  gap: 8,
                  paddingVertical: 12,
                }}
              >
                <Ionicons
                  name="person-add-outline"
                  size={16}
                  color={isDark ? "#08080E" : "#FFFFFF"}
                />
                <Text style={getPrimaryButtonLabelStyle(isDark)}>Sign Up</Text>
              </PrimaryButton>
              <TouchableOpacity
                style={[s.authBtn, s.authBtnSecondary]}
                onPress={() => router.push(AUTH_ROUTES.login)}
                testID="settings-log-in"
                activeOpacity={0.85}
              >
                <Ionicons name="log-in-outline" size={16} color={colors.text} />
                <Text style={s.authBtnSecondaryText}>Log In</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <Text style={s.sectionLabel}>DATA</Text>
        <View style={s.card}>
          <SettingsRow
            icon="refresh-outline"
            title="Reset All Data"
            subtitle="Erase all workouts and plans"
            colors={colors}
            s={s}
            destructive
            iconColor={colors.destructive}
            testID="settings-reset-data"
            right={
              <TouchableOpacity
                style={s.resetBtn}
                onPress={handleResetAllData}
                disabled={resetting}
                testID="settings-reset-data-btn"
                activeOpacity={0.7}
              >
                <Text style={s.resetBtnText}>{resetting ? "…" : "Reset"}</Text>
              </TouchableOpacity>
            }
          />
          <SettingsRow
            icon="time-outline"
            title="History"
            subtitle="Past workouts and session activity"
            onPress={() => router.push("/history")}
            testID="settings-history"
            colors={colors}
            s={s}
            showDivider
          />
        </View>

        <Text style={s.sectionLabel}>APPEARANCE</Text>
        <View style={s.card}>
          <SettingsRow
            icon={isDark ? "moon" : "sunny"}
            title="Display Mode"
            subtitle={isDark ? "Dark mode active" : "Light mode active"}
            colors={colors}
            s={s}
            right={
              <Switch
                value={isDark}
                onValueChange={toggleTheme}
                trackColor={{ false: colors.border, true: colors.amber }}
                thumbColor={colors.surface}
              />
            }
          />
        </View>

        <Text style={s.sectionLabel}>HELP</Text>
        <View style={s.card}>
          <SettingsRow
            icon="book-outline"
            title="How to Use"
            subtitle="Quick guide to get started"
            onPress={() => router.push("/how-to-use")}
            testID="settings-how-to-use"
            colors={colors}
            s={s}
          />
          <SettingsRow
            icon="chatbubble-ellipses-outline"
            title="Support"
            subtitle="Questions, bugs, or feedback"
            onPress={openSupport}
            testID="settings-support"
            colors={colors}
            s={s}
            showDivider
          />
        </View>

        <Text style={s.sectionLabel}>ABOUT</Text>
        <View style={s.card}>
          <SettingsRow
            icon="information-circle-outline"
            title="About Toned"
            subtitle="What this app is and who it’s for"
            onPress={() => router.push("/about")}
            testID="settings-about"
            colors={colors}
            s={s}
          />
          <SettingsRow
            icon="shield-outline"
            title="Privacy Policy"
            subtitle="How your data is handled"
            onPress={openPrivacy}
            testID="settings-privacy"
            colors={colors}
            s={s}
            showDivider
          />
          <View style={s.divider} />
          <View style={s.infoRow}>
            <Text style={s.infoLabel}>Version</Text>
            <Text style={s.infoValue}>{appVersion}</Text>
          </View>
          <View style={s.divider} />
          <TouchableOpacity
            style={s.infoRow}
            onPress={() => Linking.openURL("https://github.com/mhizsean")}
            activeOpacity={0.7}
            testID="settings-built-by"
          >
            <Text style={s.infoLabel}>Built by</Text>
            <View style={s.linkValue}>
              <Text style={[s.infoValue, { color: colors.amber }]}>__mzsn</Text>
              <Ionicons
                name="open-outline"
                size={14}
                color={colors.amber}
                style={s.linkIcon}
              />
            </View>
          </TouchableOpacity>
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
    sectionLabel: {
      fontFamily: fonts.body,
      fontSize: 10,
      color: colors.muted,
      letterSpacing: 2,
      marginBottom: 8,
      marginTop: 20,
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      overflow: "hidden",
    },
    accountCard: {
      padding: 16,
      gap: 16,
    },
    signedInCard: {
      padding: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    accountTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.elevated,
      alignItems: "center",
      justifyContent: "center",
    },
    accountText: {
      flex: 1,
      minWidth: 0,
    },
    accountTitle: {
      fontFamily: fonts.bodySemi,
      fontSize: 16,
      color: colors.text,
    },
    accountSub: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.muted,
      marginTop: 2,
    },
    editProfile: {
      fontFamily: fonts.bodySemi,
      fontSize: 13,
      color: colors.amber,
    },
    authActions: {
      flexDirection: "row",
      gap: 10,
    },
    authBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      paddingVertical: 12,
      borderRadius: 10,
    },
    authBtnSecondary: {
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.border,
    },
    authBtnSecondaryText: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.text,
    },
    menuRow: {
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
    infoRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 14,
      paddingHorizontal: 16,
    },
    infoLabel: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.text,
    },
    infoValue: {
      fontFamily: fonts.mono,
      fontSize: 13,
      color: colors.muted,
    },
    linkValue: {
      flexDirection: "row",
      alignItems: "center",
    },
    linkIcon: {
      marginLeft: 4,
    },
    resetBtn: {
      borderWidth: 1,
      borderColor: colors.destructive,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 7,
    },
    resetBtnText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 12,
      color: colors.destructive,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginHorizontal: 16,
    },
  });
}
