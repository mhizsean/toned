import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { PROFILE_ROUTES } from "../../constants/auth";
import { confirmDestructive } from "../../utils/alerts";
import { goBack } from "../../utils/navigation";
import ProfilePhotoSection from "../../components/profile/ProfilePhotoSection";
import ProfilePersonalInfoSection from "../../components/profile/ProfilePersonalInfoSection";
import ProfileTrainingSection from "../../components/profile/ProfileTrainingSection";
import ProfileBodyMetricsSection from "../../components/profile/ProfileBodyMetricsSection";
import ProfileBodyGoalSection from "../../components/profile/ProfileBodyGoalSection";
import ProfilePrefsHealthSection from "../../components/profile/ProfilePrefsHealthSection";
import TemplateExercisePicker from "../../components/TemplateExercisePicker";
import {
  fonts,
  ColorScheme,
  primaryButtonLabelDark,
  primaryButtonLabelLight,
} from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { useProfileStore } from "../../store/profileStore";
import { EMPTY_PROFILE, UserProfile } from "../../types/profile";
import { cloneProfile, profilesEqual } from "../../utils/profile";
import { formatUsernameInput, isValidUsername, normalizeUsername } from "../../utils/username";
import { useUsernameAvailability } from "../../hooks/useUsernameAvailability";

export default function ProfileScreen() {
  const { colors, isDark } = useTheme();
  const s = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const profile = useProfileStore((state) => state.profile);
  const isSignedIn = useProfileStore((state) => state.isSignedIn);
  const updateProfile = useProfileStore((state) => state.updateProfile);

  const [draft, setDraft] = useState<UserProfile>(() =>
    cloneProfile(profile ?? EMPTY_PROFILE),
  );
  const [showFavouritePicker, setShowFavouritePicker] = useState(false);

  useEffect(() => {
    if (!isSignedIn || !profile) {
      router.replace("/settings");
      return;
    }
    setDraft(cloneProfile(profile));
  }, [isSignedIn, profile]);

  const isDirty = useMemo(() => {
    if (!profile) return false;
    return !profilesEqual(draft, profile);
  }, [draft, profile]);
  const usernameValid =
    draft.username.trim() === "" || isValidUsername(draft.username);
  const usernameCheck = useUsernameAvailability(draft.username, {
    currentUsername: profile?.username,
  });
  const usernamePending =
    isValidUsername(draft.username) &&
    usernameCheck.status !== "available" &&
    usernameCheck.status !== "error";
  const usernameChanged =
    normalizeUsername(draft.username) !==
    normalizeUsername(profile?.username ?? "");
  const usernameHint = !usernameChanged
    ? undefined
    : usernameCheck.status === "checking"
      ? "Checking…"
      : usernameCheck.status === "available"
        ? "Username is available"
        : undefined;
  const canSave =
    isDirty &&
    usernameValid &&
    usernameCheck.status !== "taken" &&
    !usernamePending;

  const patchDraft = (patch: Partial<UserProfile>) => {
    setDraft((current) => ({ ...current, ...patch }));
  };

  const handleSave = () => {
    if (!canSave || !profile) return;
    void (async () => {
      await updateProfile({
        ...draft,
        name: draft.name.trim(),
        username: formatUsernameInput(draft.username),
        email: draft.email.trim(),
        age: draft.age.trim(),
        height: draft.height.trim(),
        weight: draft.weight.trim(),
        bodyGoal: draft.bodyGoal.trim(),
        bodyGoalDate: draft.bodyGoalDate.trim(),
        limitations: draft.limitations.trim(),
        favouriteExercises: [...draft.favouriteExercises],
      });
      goBack(PROFILE_ROUTES.profile);
    })();
  };

  const leaveEdit = () => {
    goBack(PROFILE_ROUTES.profile);
  };

  const discardAndLeave = () => {
    if (!isDirty) {
      leaveEdit();
      return;
    }
    confirmDestructive({
      title: "Discard changes?",
      message: "You have unsaved edits to your profile.",
      confirmLabel: "Discard",
      onConfirm: leaveEdit,
    });
  };

  if (!isSignedIn || !profile) {
    return null;
  }

  return (
    <SafeAreaView style={s.safe} edges={["top", "bottom"]} testID="profile-edit-screen">
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={s.header}>
          <TouchableOpacity
            onPress={discardAndLeave}
            style={s.back}
            accessibilityLabel="Go back"
            testID="profile-back"
          >
            <Ionicons name="chevron-back" size={18} color={colors.subtext} />
            <Text style={s.backLabel}>BACK</Text>
          </TouchableOpacity>
          <Text style={s.title}>PROFILE</Text>
          <TouchableOpacity
            onPress={handleSave}
            disabled={!canSave}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSave }}
            testID="profile-save-header"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={[s.saveLabel, !canSave && s.saveLabelDisabled]}>
              SAVE
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={s.flex}
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <ProfilePhotoSection
            name={draft.name}
            email={draft.email}
            avatarId={draft.avatarId}
            onChangeAvatar={(avatarId) => patchDraft({ avatarId })}
          />

          <ProfilePersonalInfoSection
            name={draft.name}
            username={draft.username}
            email={draft.email}
            age={draft.age}
            gender={draft.gender}
            usernameError={
              usernameCheck.status === "taken"
                ? (usernameCheck.reason ?? "That username is taken")
                : undefined
            }
            usernameHint={usernameHint}
            usernameHintTone={
              usernameChanged && usernameCheck.status === "available"
                ? "success"
                : "muted"
            }
            onChangeName={(name) => patchDraft({ name })}
            onChangeUsername={(username) => patchDraft({ username })}
            onChangeAge={(age) => patchDraft({ age })}
            onChangeGender={(gender) => patchDraft({ gender })}
          />

          <ProfileTrainingSection
            goals={draft.goals}
            experience={draft.experience}
            frequency={draft.frequency}
            sessionLength={draft.sessionLength}
            onChangeGoals={(goals) => patchDraft({ goals })}
            onChangeExperience={(experience) => patchDraft({ experience })}
            onChangeFrequency={(frequency) => patchDraft({ frequency })}
            onChangeSessionLength={(sessionLength) =>
              patchDraft({ sessionLength })
            }
          />

          <ProfileBodyMetricsSection
            height={draft.height}
            heightUnit={draft.heightUnit}
            weight={draft.weight}
            weightUnit={draft.weightUnit}
            onChangeHeight={(height) => patchDraft({ height })}
            onChangeHeightUnit={(heightUnit) => patchDraft({ heightUnit })}
            onChangeWeight={(weight) => patchDraft({ weight })}
            onChangeWeightUnit={(weightUnit) => patchDraft({ weightUnit })}
          />

          <ProfileBodyGoalSection
            bodyGoal={draft.bodyGoal}
            bodyGoalDate={draft.bodyGoalDate}
            onChangeBodyGoal={(bodyGoal) => patchDraft({ bodyGoal })}
            onChangeBodyGoalDate={(bodyGoalDate) =>
              patchDraft({ bodyGoalDate })
            }
          />

          <ProfilePrefsHealthSection
            trainLocation={draft.trainLocation}
            favouriteExercises={draft.favouriteExercises}
            limitations={draft.limitations}
            onChangeTrainLocation={(trainLocation) =>
              patchDraft({ trainLocation })
            }
            onRemoveFavourite={(name) =>
              setDraft((current) => ({
                ...current,
                favouriteExercises: current.favouriteExercises.filter(
                  (item) => item !== name,
                ),
              }))
            }
            onAddFavouritePress={() => setShowFavouritePicker(true)}
            onChangeLimitations={(limitations) => patchDraft({ limitations })}
          />
        </ScrollView>

        <View style={s.footer}>
          <TouchableOpacity
            style={s.footerBtn}
            onPress={discardAndLeave}
            testID="profile-cancel"
            accessibilityLabel="Cancel"
          >
            <Text style={s.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.footerBtn, s.saveBtn, !canSave && s.saveBtnDisabled]}
            onPress={handleSave}
            disabled={!canSave}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSave }}
            testID="profile-save-footer"
          >
            <Text
              style={[s.saveBtnText, !canSave && s.saveBtnTextDisabled]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              SAVE →
            </Text>
          </TouchableOpacity>
        </View>

        <TemplateExercisePicker
          visible={showFavouritePicker}
          onClose={() => setShowFavouritePicker(false)}
          addedExercises={draft.favouriteExercises}
          onAddSelected={(names) => {
            setDraft((current) => ({
              ...current,
              favouriteExercises: [
                ...current.favouriteExercises,
                ...names.filter(
                  (name) => !current.favouriteExercises.includes(name),
                ),
              ],
            }));
            setShowFavouritePicker(false);
          }}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function createStyles(colors: ColorScheme, isDark: boolean) {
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
    saveLabel: {
      fontFamily: fonts.bodySemi,
      fontSize: 13,
      letterSpacing: 1,
      color: colors.amber,
      textAlign: "right",
      minWidth: 72,
    },
    saveLabelDisabled: {
      color: colors.muted,
    },
    scroll: {
      paddingHorizontal: 20,
      paddingBottom: 24,
      gap: 24,
    },
    footer: {
      flexDirection: "row",
      alignItems: "stretch",
      gap: 10,
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 8,
    },
    footerBtn: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 0,
      height: 56,
      borderRadius: 999,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 10,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.destructive,
    },
    cancelText: {
      fontFamily: fonts.display,
      fontSize: 20,
      letterSpacing: 1,
      color: colors.text,
    },
    saveBtn: {
      backgroundColor: colors.amber,
      borderColor: colors.amber,
    },
    saveBtnDisabled: {
      backgroundColor: colors.elevated,
      borderColor: colors.elevated,
    },
    saveBtnText: {
      fontFamily: fonts.display,
      fontSize: 20,
      letterSpacing: 1,
      color: isDark ? primaryButtonLabelDark : primaryButtonLabelLight,
    },
    saveBtnTextDisabled: {
      color: colors.muted,
    },
  });
}
