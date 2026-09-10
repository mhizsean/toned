import { useMemo } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import AuthChoiceChips from "../auth/AuthChoiceChips";
import {
  LIMITATIONS_MAX_LENGTH,
  TRAIN_LOCATIONS,
  TrainLocationId,
} from "../../constants/onboarding";
import { fonts, ColorScheme } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import AuthTextArea from "../auth/AuthTextArea";
import { PROFILE_HINTS } from "../../content/profileHints";

type Props = {
  trainLocation: TrainLocationId | null;
  favouriteExercises: string[];
  limitations: string;
  onChangeTrainLocation: (id: TrainLocationId) => void;
  onRemoveFavourite: (name: string) => void;
  onAddFavouritePress: () => void;
  onChangeLimitations: (value: string) => void;
};

export default function ProfilePrefsHealthSection({
  trainLocation,
  favouriteExercises,
  limitations,
  onChangeTrainLocation,
  onRemoveFavourite,
  onAddFavouritePress,
  onChangeLimitations,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.root} testID="profile-prefs-health">
      <View style={s.section}>
        <View>
          <Text style={s.sectionTitle}>TRAINING PREFERENCES (Optional)</Text>
          <Text style={s.sectionSub}>{PROFILE_HINTS.trainPrefs}</Text>
        </View>

        <AuthChoiceChips
          label="WHERE DO YOU TRAIN?"
          options={TRAIN_LOCATIONS}
          selected={trainLocation}
          onSelect={onChangeTrainLocation}
          testIDPrefix="profile-train"
          variant="filled"
        />

        <View>
          <Text style={s.subLabel}>FAVOURITE EXERCISES (Optional)</Text>
          {favouriteExercises.length > 0 ? (
            <View style={s.chipRow}>
              {favouriteExercises.map((name) => (
                <View key={name} style={s.favChip}>
                  <Text style={s.favChipText} numberOfLines={1}>
                    {name}
                  </Text>
                  <TouchableOpacity
                    onPress={() => onRemoveFavourite(name)}
                    accessibilityLabel={`Remove ${name}`}
                    testID={`profile-fav-remove-${name}`}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Text style={s.favChipRemove}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : null}
          <TouchableOpacity
            onPress={onAddFavouritePress}
            testID="profile-add-favourite"
            accessibilityRole="button"
            accessibilityLabel="Add exercise"
            style={s.addLink}
          >
            <Text style={s.addLinkText}>+ Add exercise</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={s.section}>
        <View>
          <Text style={s.sectionTitle}>HEALTH & LIMITATIONS (Optional)</Text>
          <Text style={s.sectionSub}>
            {PROFILE_HINTS.limitations}
          </Text>
        </View>

        <AuthTextArea
          label="INJURIES OR LIMITATIONS"
          value={limitations}
          onChangeText={onChangeLimitations}
          placeholder="e.g. Lower back pain, bad left knee, shoulder impingement"
          maxLength={LIMITATIONS_MAX_LENGTH}
          showCounter
          testID="profile-limitations"
        />
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    root: {
      gap: 24,
    },
    section: {
      gap: 14,
    },
    sectionTitle: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 1.4,
      color: colors.muted,
    },
    sectionSub: {
      marginTop: 4,
      marginBottom: 10,
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.muted,
    },
    subLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 1.2,
      color: colors.muted,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 10,
    },
    favChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      maxWidth: "100%",
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.amber,
      paddingVertical: 8,
      paddingHorizontal: 12,
      backgroundColor: colors.surface,
    },
    favChipText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 13,
      color: colors.amber,
      flexShrink: 1,
    },
    favChipRemove: {
      fontFamily: fonts.body,
      fontSize: 16,
      color: colors.amber,
      lineHeight: 16,
    },
    addLink: {
      alignSelf: "flex-start",
      paddingVertical: 4,
    },
    addLinkText: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.amber,
    },
  });
}
