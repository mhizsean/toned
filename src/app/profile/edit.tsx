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
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";
import ProfilePhotoSection from "../../components/profile/ProfilePhotoSection";
import ProfilePersonalInfoSection from "../../components/profile/ProfilePersonalInfoSection";
import ProfileTrainingSection from "../../components/profile/ProfileTrainingSection";
import ProfileBodyMetricsSection from "../../components/profile/ProfileBodyMetricsSection";
import ProfileBodyGoalSection from "../../components/profile/ProfileBodyGoalSection";
import ProfilePrefsHealthSection from "../../components/profile/ProfilePrefsHealthSection";
import TemplateExercisePicker from "../../components/TemplateExercisePicker";
import { fonts, ColorScheme } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { useProfileStore } from "../../store/profileStore";
import { EMPTY_PROFILE, UserProfile } from "../../types/profile";
import { cloneProfile, profilesEqual } from "../../utils/profile";

export default function ProfileScreen() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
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

  const patchDraft = (patch: Partial<UserProfile>) => {
    setDraft((current) => ({ ...current, ...patch }));
  };

  const handleSave = () => {
    if (!isDirty || !profile) return;
    void (async () => {
      await updateProfile({
        ...draft,
        name: draft.name.trim(),
        email: draft.email.trim(),
        age: draft.age.trim(),
        height: draft.height.trim(),
        weight: draft.weight.trim(),
        bodyGoal: draft.bodyGoal.trim(),
        bodyGoalDate: draft.bodyGoalDate.trim(),
        limitations: draft.limitations.trim(),
        favouriteExercises: [...draft.favouriteExercises],
      });
      router.back();
    })();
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
            onPress={() => router.back()}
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
            disabled={!isDirty}
            accessibilityRole="button"
            accessibilityState={{ disabled: !isDirty }}
            testID="profile-save-header"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={[s.saveLabel, !isDirty && s.saveLabelDisabled]}>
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
            email={draft.email}
            age={draft.age}
            gender={draft.gender}
            onChangeName={(name) => patchDraft({ name })}
            onChangeEmail={(email) => patchDraft({ email })}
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
          <AuthPrimaryButton
            label="SAVE CHANGES →"
            onPress={handleSave}
            disabled={!isDirty}
            testID="profile-save-footer"
          />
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
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 8,
    },
  });
}
