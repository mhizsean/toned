import { useCallback, useEffect, useMemo } from "react";
import { usePullToRefresh } from "../../hooks/usePullToRefresh";
import { refreshProfileScreen } from "../../utils/screenRefresh";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import ProfileAvatar from "../../components/ProfileAvatar";
import ProfileViewCard from "../../components/profile/ProfileViewCard";
import { PROFILE_ROUTES } from "../../constants/auth";
import { fonts, ColorScheme } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { useProfileStore } from "../../store/profileStore";
import {
  profileDisplayHandle,
  profileDisplayName,
} from "../../utils/username";
import {
  buildBodyMetricsRows,
  buildGoalsRows,
  buildTrainingPrefsRows,
  formatProfileDemographics,
} from "../../utils/profileDisplay";

export default function ProfileViewScreen() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const profile = useProfileStore((state) => state.profile);
  const isSignedIn = useProfileStore((state) => state.isSignedIn);

  const onPullRefresh = useCallback(() => refreshProfileScreen(), []);
  const { refreshControl } = usePullToRefresh(onPullRefresh);

  useEffect(() => {
    if (!isSignedIn || !profile) {
      router.replace("/settings");
    }
  }, [isSignedIn, profile]);

  if (!isSignedIn || !profile) {
    return null;
  }

  const name = profileDisplayName(profile);
  const handle = profileDisplayHandle(profile);
  const demographics = formatProfileDemographics(profile);
  const goalsRows = buildGoalsRows(profile);
  const bodyRows = buildBodyMetricsRows(profile);
  const trainingRows = buildTrainingPrefsRows(profile);
  const favourites = profile.favouriteExercises ?? [];

  return (
    <SafeAreaView
      style={s.safe}
      edges={["top", "bottom"]}
      testID="profile-view-screen"
    >
      <View style={s.header}>
        <TouchableOpacity
          onPress={() => router.replace("/settings")}
          style={s.back}
          accessibilityLabel="Go back"
          testID="profile-view-back"
        >
          <Ionicons name="chevron-back" size={18} color={colors.subtext} />
          <Text style={s.backLabel}>BACK</Text>
        </TouchableOpacity>
        <Text style={s.title}>YOUR PROFILE</Text>
        <TouchableOpacity
          onPress={() => router.push(PROFILE_ROUTES.edit)}
          accessibilityRole="button"
          accessibilityLabel="Edit profile"
          testID="profile-view-edit"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={s.editLabel}>EDIT</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={s.flex}
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        testID="profile-scroll"
      >
        <View style={s.identity} testID="profile-view-identity">
          <ProfileAvatar
            name={name}
            email={profile.username}
            avatarId={profile.avatarId}
            size={96}
            testID="profile-view-avatar"
          />
          <Text style={s.name}>{name}</Text>
          {handle && handle !== name ? (
            <Text style={s.demographics}>{handle}</Text>
          ) : null}
          {demographics ? (
            <Text style={s.demographics}>{demographics}</Text>
          ) : null}
        </View>

        <ProfileViewCard
          title="YOUR GOALS"
          rows={goalsRows}
          testID="profile-view-goals"
        />

        <ProfileViewCard
          title="BODY METRICS"
          rows={bodyRows}
          testID="profile-view-body"
        />

        <ProfileViewCard
          title="TRAINING PREFERENCES"
          rows={trainingRows}
          testID="profile-view-training"
          footer={
            <View style={s.favBlock}>
              <Text style={s.favLabel}>Favourite exercises</Text>
              {favourites.length > 0 ? (
                <View style={s.favRow}>
                  {favourites.map((exercise) => (
                    <View key={exercise} style={s.favChip}>
                      <Text style={s.favChipText}>{exercise}</Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={s.favEmpty}>None yet — add some in Edit</Text>
              )}
            </View>
          }
        />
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
    flex: {
      flex: 1,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    back: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
      minWidth: 72,
    },
    backLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 12,
      letterSpacing: 1,
      color: colors.subtext,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 22,
      letterSpacing: 1.5,
      color: colors.text,
    },
    editLabel: {
      fontFamily: fonts.bodySemi,
      fontSize: 13,
      letterSpacing: 1,
      color: colors.amber,
      textAlign: "right",
      minWidth: 72,
    },
    scroll: {
      paddingHorizontal: 20,
      paddingBottom: 32,
      gap: 22,
    },
    identity: {
      alignItems: "center",
      paddingTop: 12,
      paddingBottom: 4,
      gap: 8,
    },
    name: {
      fontFamily: fonts.bodySemi,
      fontSize: 28,
      color: colors.text,
      marginTop: 4,
    },
    demographics: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.subtext,
    },
    favBlock: {
      paddingHorizontal: 16,
      paddingTop: 14,
      paddingBottom: 16,
      gap: 10,
    },
    favLabel: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.subtext,
    },
    favRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    favChip: {
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.amber,
      paddingVertical: 8,
      paddingHorizontal: 12,
      backgroundColor: colors.background,
    },
    favChipText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 13,
      color: colors.amber,
    },
    favEmpty: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
    },
  });
}
