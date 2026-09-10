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
import {
  useEffect,
  useMemo,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { fonts, ColorScheme, radius } from "../constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTabBarInset } from "../hooks/useTabBarInset";
import { MZSN_SITE_URL, PRIVACY_POLICY_URL, TERMS_URL } from "../constants/links";
import { AUTH_ROUTES, PROFILE_ROUTES } from "../constants/auth";
import { useWorkoutStore } from "../store/workoutStore";
import { useSessionTemplateStore } from "../store/sessionTemplateStore";
import { useProfileStore } from "../store/profileStore";
import { useWeightLogStore } from "../store/weightLogStore";
import { deleteAccount, logout, resetCloudData } from "../api/auth";
import { getErrorMessage } from "../api/errors";
import { confirmDestructive } from "../utils/alerts";
import { refreshCatalogueForCurrentUser } from "../utils/exerciseCatalogue";
import { SYNC_ENABLED_KEY } from "../constants/sync";
import { syncSignedInCloudData } from "../utils/cloudSync";
import { profileDisplayHandle, profileDisplayName } from "../utils/username";
import PrimaryButton, {
  getPrimaryButtonLabelStyle,
} from "../components/PrimaryButton";
import ProfileAvatar from "../components/ProfileAvatar";
import DeleteAccountModal from "../components/DeleteAccountModal";

export { SYNC_ENABLED_KEY } from "../constants/sync";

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
  subtitle?: string;
  onPress?: () => void;
  right?: ReactNode;
  testID?: string;
  colors: ColorScheme;
  s: ReturnType<typeof createStyles>;
  showDivider?: boolean;
  destructive?: boolean;
  iconColor?: string;
}) {
  const accent = destructive ? colors.destructive : undefined;
  const content = (
    <>
      <View style={[s.iconWrap, destructive && s.iconWrapDestructive]}>
        <Ionicons
          name={icon}
          size={18}
          color={iconColor ?? accent ?? colors.subtext}
        />
      </View>
      <View style={s.rowLeft}>
        <Text
          style={[s.rowTitle, destructive && { color: colors.destructive }]}
        >
          {title}
        </Text>
        {subtitle ? <Text style={s.rowSub}>{subtitle}</Text> : null}
      </View>
      {right ?? (
        <Ionicons
          name="chevron-forward"
          size={18}
          color={accent ?? colors.muted}
        />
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
  const resetWeightLog = useWeightLogStore((state) => state.resetWeightLog);
  const isSignedIn = useProfileStore((state) => state.isSignedIn);
  const profile = useProfileStore((state) => state.profile);
  const signOut = useProfileStore((state) => state.signOut);
  const [resetting, setResetting] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [syncEnabled, setSyncEnabled] = useState(true);

  useEffect(() => {
    void AsyncStorage.getItem(SYNC_ENABLED_KEY).then((value) => {
      if (value != null) {
        setSyncEnabled(value === "true");
      }
    });
  }, []);

  const handleSyncToggle = (value: boolean) => {
    setSyncEnabled(value);
    void AsyncStorage.setItem(SYNC_ENABLED_KEY, String(value));
    if (value && isSignedIn) {
      void syncSignedInCloudData("push-pull").catch(() => {});
    }
  };

  const openPrivacy = () => {
    const url = PRIVACY_POLICY_URL.trim();
    if (url) {
      Linking.openURL(url);
      return;
    }
    router.push("/privacy");
  };

  const openTerms = () => {
    Linking.openURL(TERMS_URL);
  };

  const openSupport = () => {
    router.push("/support");
  };

  const handleResetAllData = () => {
    if (resetting) return;
    confirmDestructive({
      title: "Reset all data?",
      message: isSignedIn
        ? "This erases workouts, history, plans, saved exercises, custom templates, and weigh-ins on this device and in your cloud account. Theme preference is kept. This cannot be undone."
        : "This erases workouts, history, plans, saved exercises, custom templates, and weigh-ins. Theme preference is kept. This cannot be undone.",
      confirmLabel: "Reset",
      onConfirm: () => {
        void (async () => {
          setResetting(true);
          try {
            if (isSignedIn) {
              await resetCloudData();
            }
            await Promise.all([
              resetAllData(),
              resetAllTemplates(),
              resetWeightLog(),
            ]);
          } catch (err) {
            const message = getErrorMessage(err, "Please try again.");
            Alert.alert(
              "Couldn’t reset data",
              message.toLowerCase().includes("token") ||
                message.toLowerCase().includes("authenticated")
                ? "Your session expired. Log out and log back in, then try again."
                : message,
            );
          } finally {
            setResetting(false);
          }
        })();
      },
    });
  };

  const handleLogOut = () => {
    void (async () => {
      try {
        await logout();
      } catch {
        // Still clear local session if the network call fails
      }
      await signOut();
      void refreshCatalogueForCurrentUser();
    })();
  };

  const handleDeleteAccount = () => {
    void (async () => {
      try {
        await deleteAccount();
      } catch {
        // Still clear local session if the network call fails
      }
      await signOut();
      void refreshCatalogueForCurrentUser();
      setShowDeleteAccount(false);
    })();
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
            accessibilityLabel="View profile"
          >
            <ProfileAvatar
              name={profileDisplayName(profile)}
              email={profile.username}
              avatarId={profile.avatarId}
              testID="settings-profile-avatar"
            />
            <View style={s.accountText}>
              <Text style={s.accountTitle} numberOfLines={1}>
                {profileDisplayName(profile)}
              </Text>
              {profileDisplayHandle(profile) &&
              profileDisplayName(profile) !== profileDisplayHandle(profile) ? (
                <Text style={s.accountSub} numberOfLines={1}>
                  {profileDisplayHandle(profile)}
                </Text>
              ) : null}
            </View>
            <Text style={s.editProfile}>Your Profile →</Text>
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

        <Text style={s.sectionLabel}>NOTIFICATIONS</Text>
        <View style={s.card}>
          <SettingsRow
            icon="notifications-outline"
            title="Notifications"
            subtitle="Choose which reminders you get"
            onPress={() => router.push("/notification-settings")}
            testID="settings-notifications"
            colors={colors}
            s={s}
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
          <SettingsRow
            icon="document-text-outline"
            title="Terms & Conditions"
            subtitle="Rules for using Toned"
            onPress={openTerms}
            testID="settings-terms"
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
            onPress={() => Linking.openURL(MZSN_SITE_URL)}
            activeOpacity={0.7}
            testID="settings-built-by"
          >
            <Text style={s.infoLabel}>Built by</Text>
            <View style={s.linkValue}>
              <Text style={[s.infoValue, { color: colors.amber }]}>mzsn</Text>
              <Ionicons
                name="open-outline"
                size={14}
                color={colors.amber}
                style={s.linkIcon}
              />
            </View>
          </TouchableOpacity>
        </View>

        <Text style={s.sectionLabel}>DATA</Text>
        <View style={s.card}>
          <SettingsRow
            icon="server-outline"
            title="Sync Data"
            subtitle={
              isSignedIn
                ? syncEnabled
                  ? "Syncing to your account"
                  : "Sync is paused"
                : "Sign in to sync across devices"
            }
            colors={colors}
            s={s}
            iconColor={colors.amber}
            testID="settings-sync-data"
            right={
              <Switch
                value={isSignedIn ? syncEnabled : false}
                onValueChange={handleSyncToggle}
                disabled={!isSignedIn}
                trackColor={{ false: colors.border, true: colors.amber }}
                thumbColor={colors.surface}
                testID="settings-sync-toggle"
              />
            }
          />
          <SettingsRow
            icon="refresh-outline"
            title="Reset All Data"
            subtitle="Erase all workouts and plans"
            colors={colors}
            s={s}
            showDivider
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
          <SettingsRow
            icon="trophy-outline"
            title="Records"
            subtitle="Best sets, weekly volume, and body weight"
            onPress={() => router.push("/prs")}
            testID="settings-records"
            colors={colors}
            s={s}
            showDivider
          />
        </View>

        {isSignedIn ? (
          <>
            <Text style={s.sectionLabel}>ACCOUNT</Text>
            <View style={s.card}>
              <SettingsRow
                icon="key-outline"
                title="Change Password"
                subtitle="Update your account password"
                onPress={() => router.push(AUTH_ROUTES.changePassword)}
                testID="settings-change-password"
                colors={colors}
                s={s}
              />
              <SettingsRow
                icon="log-out-outline"
                title="Log Out"
                onPress={handleLogOut}
                testID="settings-log-out"
                colors={colors}
                s={s}
                showDivider
              />
              <SettingsRow
                icon="trash-outline"
                title="Delete Account"
                onPress={() => setShowDeleteAccount(true)}
                testID="settings-delete-account"
                colors={colors}
                s={s}
                showDivider
                destructive
                iconColor={colors.destructive}
              />
            </View>
          </>
        ) : null}
      </ScrollView>

      <DeleteAccountModal
        visible={showDeleteAccount}
        onCancel={() => setShowDeleteAccount(false)}
        onConfirm={handleDeleteAccount}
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
    iconWrapDestructive: {
      backgroundColor: "rgba(239,68,68,0.14)",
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
