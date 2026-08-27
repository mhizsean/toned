import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from "react-native";
import { useMemo, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useWorkoutStore } from "../store/workoutStore";
import { WorkoutSet } from "../types";
import { pluralize } from "../utils/text";
import RemoveTemplateModal from "../components/RemoveTemplateModal";
import StartSessionModal from "../components/StartSessionModal";
import PrimaryButton from "../components/PrimaryButton";
import {
  formatSessionTemplateSetReps,
  getSessionTemplateById,
  groupSessionTemplateExercises,
  hasCardioBlocks,
  uniqueTemplateExerciseNames,
} from "../data/sessionTemplates";
import { useSessionTemplateStore } from "../store/sessionTemplateStore";
import { promptSignIn, SIGN_IN_TO_EDIT_TEMPLATE, SIGN_IN_TO_SAVE_TEMPLATE } from "../utils/alerts";

export default function SessionTemplateScreen() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const { id } = useLocalSearchParams<{ id?: string }>();
  const overrides = useSessionTemplateStore((state) => state.overrides);
  const removedIds = useSessionTemplateStore((state) => state.removedIds);
  const saveTemplate = useSessionTemplateStore((state) => state.saveTemplate);
  const removeTemplate = useSessionTemplateStore((state) => state.removeTemplate);
  const template = useMemo(() => {
    if (!id || removedIds.includes(id)) return undefined;
    return overrides[id] ?? getSessionTemplateById(id);
  }, [id, overrides, removedIds]);
  const { startSession } = useWorkoutStore();
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [showStartModal, setShowStartModal] = useState(false);

  if (!template) {
    return (
      <SafeAreaView style={s.safe} edges={["top", "bottom"]}>
        <View style={s.topBar}>
          <TouchableOpacity
            style={s.iconBtn}
            onPress={() => router.back()}
            testID="session-template-back"
          >
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>
        <View style={s.missing}>
          <Text style={s.missingTitle}>SESSION NOT FOUND</Text>
          <Text style={s.missingSub}>This template is no longer available</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isSaved = template.source === "saved";

  const confirmStart = async () => {
    setShowStartModal(false);
    const exercises = uniqueTemplateExerciseNames(template).map((name) => ({
      name,
      sets: [] as WorkoutSet[],
    }));
    await startSession(exercises);
    router.replace("/session");
  };

  const handleBookmark = async () => {
    if (isSaved) {
      setShowRemoveModal(true);
      return;
    }
    if (!promptSignIn(SIGN_IN_TO_SAVE_TEMPLATE)) return;
    await saveTemplate(template);
  };

  const confirmRemove = async () => {
    if (!isSaved) return;
    setShowRemoveModal(false);
    const templateId = template.id;
    await removeTemplate(templateId);
    const stillAvailable =
      useSessionTemplateStore.getState().getTemplate(templateId) != null;
    if (!stillAvailable) {
      router.back();
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={["top", "bottom"]}>
      <View style={s.topBar}>
        <TouchableOpacity
          style={s.iconBtn}
          onPress={() => router.back()}
          testID="session-template-back"
        >
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={s.topTitle} numberOfLines={1}>
          {template.title}
        </Text>
        <TouchableOpacity
          style={s.iconBtn}
          onPress={() => void handleBookmark()}
          accessibilityLabel={isSaved ? "Unsave template" : "Save template"}
          testID="session-template-bookmark"
        >
          <Ionicons
            name={isSaved ? "bookmark" : "bookmark-outline"}
            size={20}
            color={isSaved ? colors.amber : colors.text}
          />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text style={s.heroTitle}>{template.title.toUpperCase()}</Text>
        <Text style={s.description}>{template.description}</Text>

        <View style={s.metaRow}>
          <View style={s.chip}>
            <Ionicons name="time-outline" size={13} color={colors.subtext} />
            <Text style={s.chipText}>{template.durationMin} min</Text>
          </View>
          <View style={s.chip}>
            <Text style={s.chipText}>
              {pluralize(
                template.exercises.length,
                hasCardioBlocks(template) ? "block" : "exercise",
              )}
            </Text>
          </View>
          <View style={s.chip}>
            <Text style={s.chipText}>{template.focus}</Text>
          </View>
        </View>

        <View style={s.sourceBadge}>
          <Text style={s.sourceBadgeText}>
            {isSaved ? "YOUR SAVED" : "SYSTEM TEMPLATE"}
          </Text>
        </View>

        <Text style={s.sectionLabel}>
          {hasCardioBlocks(template) ? "PROTOCOL" : "EXERCISES"}
        </Text>
        <View style={s.exerciseList}>
          {groupSessionTemplateExercises(template.exercises).map((group) => (
            <View key={group.phase ?? "exercises"} style={s.phaseGroup}>
              {group.phase ? (
                <Text style={s.phaseLabel}>{group.phase.toUpperCase()}</Text>
              ) : null}
              {group.items.map((exercise, index) => (
                <View
                  key={`${exercise.phase ?? exercise.name}-${exercise.durationMin ?? ""}-${exercise.level ?? ""}-${index}`}
                  style={s.exerciseCard}
                >
                  <View style={s.exerciseCopy}>
                    <Text style={s.exerciseName}>
                      {group.phase
                        ? formatSessionTemplateSetReps(exercise)
                        : exercise.name}
                    </Text>
                    {exercise.note ? (
                      <Text style={s.exerciseNote}>{exercise.note}</Text>
                    ) : null}
                  </View>
                  {group.phase ? null : (
                    <Text style={s.exerciseSets}>
                      {formatSessionTemplateSetReps(exercise)}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={s.footer}>
        <PrimaryButton
          label="Start"
          onPress={() => setShowStartModal(true)}
          testID="session-template-start"
        />
        <View style={s.secondaryRow}>
          <TouchableOpacity
            style={s.secondaryBtn}
            onPress={() => {
              if (!promptSignIn(SIGN_IN_TO_EDIT_TEMPLATE)) return;
              router.push({
                pathname: "/edit-session-template",
                params: { id: template.id },
              });
            }}
            testID="session-template-edit"
          >
            <Text style={s.secondaryBtnText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              s.secondaryBtn,
              s.removeBtn,
              !isSaved && s.removeBtnDisabled,
            ]}
            onPress={() => {
              if (!isSaved) return;
              setShowRemoveModal(true);
            }}
            disabled={!isSaved}
            accessibilityState={{ disabled: !isSaved }}
            testID="session-template-remove"
          >
            <Text
              style={[s.removeBtnText, !isSaved && s.removeBtnTextDisabled]}
            >
              Remove
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <StartSessionModal
        visible={showStartModal}
        template={template}
        onCancel={() => setShowStartModal(false)}
        onConfirm={() => void confirmStart()}
      />
      <RemoveTemplateModal
        visible={showRemoveModal}
        templateTitle={template.title}
        onCancel={() => setShowRemoveModal(false)}
        onConfirm={() => void confirmRemove()}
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
    topBar: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: spacing.screenPadding,
      paddingTop: 4,
      paddingBottom: 10,
      gap: 10,
    },
    iconBtn: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    topTitle: {
      flex: 1,
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.text,
      textAlign: "center",
    },
    scroll: {
      paddingHorizontal: spacing.screenPadding,
      paddingBottom: 24,
    },
    heroTitle: {
      fontFamily: fonts.display,
      fontSize: 34,
      lineHeight: 36,
      color: colors.text,
      letterSpacing: 1,
      marginBottom: 10,
    },
    description: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.subtext,
      marginBottom: 16,
    },
    metaRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 10,
    },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    chipText: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.subtext,
    },
    sourceBadge: {
      alignSelf: "flex-start",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 5,
      marginBottom: 24,
    },
    sourceBadgeText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 10,
      letterSpacing: 1,
      color: colors.muted,
    },
    sectionLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 10,
      letterSpacing: 2,
      color: colors.subtext,
      marginBottom: 10,
    },
    exerciseList: {
      gap: 16,
    },
    phaseGroup: {
      gap: 8,
    },
    phaseLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 10,
      letterSpacing: 1.5,
      color: colors.muted,
    },
    exerciseCard: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.lg,
      paddingHorizontal: 14,
      paddingVertical: 14,
      gap: 12,
    },
    exerciseCopy: {
      flex: 1,
      gap: 4,
    },
    exerciseName: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: colors.text,
    },
    exerciseNote: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.subtext,
    },
    exerciseSets: {
      fontFamily: fonts.mono,
      fontSize: 13,
      color: colors.subtext,
    },
    footer: {
      paddingHorizontal: spacing.screenPadding,
      paddingTop: 12,
      paddingBottom: Platform.OS === "ios" ? 8 : 16,
      gap: 10,
      // borderTopWidth: 1,
      // borderTopColor: colors.border,
      backgroundColor: colors.background,
    },
    secondaryRow: {
      flexDirection: "row",
      gap: 10,
    },
    secondaryBtn: {
      flex: 1,
      borderRadius: radius.lg,
      paddingVertical: 14,
      alignItems: "center",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    secondaryBtnText: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.text,
    },
    removeBtn: {
      borderColor: "rgba(239,68,68,0.35)",
    },
    removeBtnDisabled: {
      borderColor: colors.border,
      opacity: 0.45,
    },
    removeBtnText: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.destructive,
    },
    removeBtnTextDisabled: {
      color: colors.muted,
    },
    missing: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 40,
    },
    missingTitle: {
      fontFamily: fonts.display,
      fontSize: 28,
      color: colors.border,
      letterSpacing: 2,
    },
    missingSub: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
      marginTop: 8,
      textAlign: "center",
    },
  });
}
