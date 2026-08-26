import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  Modal,
  Pressable,
} from "react-native";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { router, useLocalSearchParams, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { DayType, PlannedScheduleExercise } from "../types";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useWorkoutStore } from "../store/workoutStore";
import {
  ExerciseCategory,
  EXERCISE_CATEGORIES,
  getCategoryDisplayLabel,
  getScheduleFocuses,
  toggleFocus,
} from "../data/exerciseTypes";
import ExerciseInfoButton from "../components/ExerciseInfoButton";
import RemoveButton from "../components/RemoveButton";
import ExerciseInfoSheet from "../components/ExerciseInfoSheet";
import TemplateExercisePicker from "../components/TemplateExercisePicker";
import DaySetupTemplateSheet from "../components/DaySetupTemplateSheet";
import PrimaryButton from "../components/PrimaryButton";
import { useExerciseInfoSheet } from "../hooks/useExerciseInfoSheet";
import { confirmDestructive } from "../utils/alerts";
import {
  filterPlannedExercisesByFocuses,
  getLibraryExercisesForFocuses,
} from "../utils/exerciseCatalogue";
import { exerciseNamesFromTemplate } from "../utils/daySetupTemplates";
import type { SessionTemplate } from "../data/sessionTemplates";

const DAY_TYPES: { emoji: string; label: string; value: DayType }[] = [
  { emoji: "🏋️", label: "Gym", value: "gym" },
  { emoji: "🏠", label: "Home", value: "home" },
  { emoji: "😴", label: "Rest", value: "rest" },
];

const FOCUS_DROPDOWN_MAX_HEIGHT = 260;

type FocusDropdownLayout = {
  x: number;
  y: number;
  width: number;
};

export default function DaySetupScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useMemo(() => createStyles(colors), [colors]);
  const { day } = useLocalSearchParams<{ day: string }>();
  const { libraryExercises, weeklySchedule, saveDaySchedule, scheduleLoaded } =
    useWorkoutStore();
  const { exerciseName, openInfo, closeInfo } = useExerciseInfoSheet();
  const focusBtnRef = useRef<View>(null);

  const existing = weeklySchedule[day];
  const hasPlan = Boolean(existing);

  const [isEditing, setIsEditing] = useState(false);
  const [showSetupIntro, setShowSetupIntro] = useState(false);
  const [type, setType] = useState<DayType>(existing?.type || "gym");
  const [focuses, setFocuses] = useState<ExerciseCategory[]>(
    getScheduleFocuses(existing),
  );
  const [showFocusPicker, setShowFocusPicker] = useState(false);
  const [focusDropdownLayout, setFocusDropdownLayout] =
    useState<FocusDropdownLayout | null>(null);
  const [exercises, setExercises] = useState<PlannedScheduleExercise[]>(
    existing?.exercises || [],
  );
  const [showExPicker, setShowExPicker] = useState(false);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [originalType, setOriginalType] = useState<DayType>(
    existing?.type || "gym",
  );
  const [originalFocuses, setOriginalFocuses] = useState<ExerciseCategory[]>(
    getScheduleFocuses(existing),
  );
  const [originalExercises, setOriginalExercises] = useState<
    PlannedScheduleExercise[]
  >(existing?.exercises || []);

  const focusExercisePool = useMemo(() => {
    if (libraryExercises.length === 0) return undefined;
    return getLibraryExercisesForFocuses(libraryExercises, focuses).map(
      (exercise) => exercise.name,
    );
  }, [focuses, libraryExercises]);

  const closeFocusPicker = useCallback(() => {
    setShowFocusPicker(false);
    setFocusDropdownLayout(null);
  }, []);

  const hydrateFromStore = useCallback(() => {
    if (!useWorkoutStore.getState().scheduleLoaded) return;
    const e = useWorkoutStore.getState().weeklySchedule[day];
    setIsEditing(false);
    setShowSetupIntro(false);
    setType(e?.type || "gym");
    setFocuses(getScheduleFocuses(e));
    setExercises(e?.exercises || []);
    setOriginalType(e?.type || "gym");
    setOriginalFocuses(getScheduleFocuses(e));
    setOriginalExercises(e?.exercises || []);
    setShowFocusPicker(false);
    setFocusDropdownLayout(null);
    setShowExPicker(false);
    setShowTemplatePicker(false);
  }, [day]);

  useFocusEffect(
    useCallback(() => {
      hydrateFromStore();
    }, [hydrateFromStore]),
  );

  useEffect(() => {
    if (!scheduleLoaded) return;
    hydrateFromStore();
  }, [scheduleLoaded, hydrateFromStore]);

  const hasChanges =
    type !== originalType ||
    JSON.stringify([...focuses].sort()) !==
      JSON.stringify([...originalFocuses].sort()) ||
    JSON.stringify(exercises) !== JSON.stringify(originalExercises);

  const saveDisabled = isSaving || !hasChanges;
  const isRest = type === "rest";
  const showEmptyState = !hasPlan && !isEditing;
  const showAddFooter = isEditing && !isRest;
  const canAddExercises = focuses.length > 0;

  const applyFocusChange = (nextFocuses: ExerciseCategory[]) => {
    setFocuses(nextFocuses);
    setExercises((prev) => filterPlannedExercisesByFocuses(prev, nextFocuses));
    if (nextFocuses.length === 0) {
      setShowExPicker(false);
      setShowTemplatePicker(false);
    }
  };

  const addExercises = (names: string[]) => {
    setExercises((current) => {
      const existingNames = new Set(current.map((exercise) => exercise.name));
      const next = [...current];
      for (const name of names) {
        if (existingNames.has(name)) continue;
        next.push({ name });
        existingNames.add(name);
      }
      return next;
    });
  };

  const addFromTemplate = (template: SessionTemplate) => {
    addExercises(exerciseNamesFromTemplate(template));
  };

  const removeExercise = (index: number) => {
    setExercises((prev) => prev.filter((_, i) => i !== index));
  };

  const enterEdit = () => {
    setIsEditing(true);
  };

  const openSetupIntro = () => {
    setShowSetupIntro(true);
  };

  const continueFromIntro = () => {
    setShowSetupIntro(false);
    setIsEditing(true);
  };

  const openFocusPicker = () => {
    const openWithLayout = (layout: FocusDropdownLayout) => {
      setFocusDropdownLayout(layout);
      setShowFocusPicker(true);
    };

    const node = focusBtnRef.current as
      | (View & {
          measureInWindow?: (
            callback: (
              x: number,
              y: number,
              width: number,
              height: number,
            ) => void,
          ) => void;
        })
      | null;

    if (typeof node?.measureInWindow !== "function") {
      openWithLayout({
        x: spacing.screenPadding,
        y: 200,
        width: 350,
      });
      return;
    }

    let measured = false;
    node.measureInWindow((x, y, width, height) => {
      measured = true;
      openWithLayout({
        x: width > 0 ? x : spacing.screenPadding,
        y: (height > 0 ? y + height : 196) + 4,
        width: width > 0 ? width : 350,
      });
    });

    queueMicrotask(() => {
      if (!measured) {
        openWithLayout({
          x: spacing.screenPadding,
          y: 200,
          width: 350,
        });
      }
    });
  };

  const handleSave = async () => {
    if (saveDisabled || !scheduleLoaded) return;

    setIsSaving(true);
    try {
      if (!isRest && focuses.length === 0) {
        await useWorkoutStore.getState().clearDaySchedule(day);
        router.navigate("/plan");
        return;
      }

      await saveDaySchedule(day, {
        type,
        focuses: isRest ? [] : focuses,
        exercises: isRest ? [] : exercises,
      });
      const saved = useWorkoutStore.getState().weeklySchedule[day];
      setOriginalType(saved?.type ?? type);
      setOriginalFocuses(getScheduleFocuses(saved));
      setOriginalExercises(saved?.exercises ?? []);
      setExercises(saved?.exercises ?? exercises);
      setIsEditing(false);
      router.navigate("/plan");
    } catch {
      Alert.alert("Save Failed", "Could not save this day. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const leaveToPlan = () => {
    hydrateFromStore();
    router.navigate("/plan");
  };

  const handleBack = () => {
    if (isEditing && hasChanges) {
      confirmDestructive({
        title: "Unsaved Changes",
        message: "You have unsaved changes. Are you sure you want to go back?",
        confirmLabel: "Discard",
        cancelLabel: "Stay",
        onConfirm: leaveToPlan,
      });
    } else {
      leaveToPlan();
    }
  };

  if (!scheduleLoaded) {
    return (
      <SafeAreaView style={s.safe} edges={["top"]}>
        <View style={s.loading}>
          <Text style={s.loadingText}>LOADING…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <TouchableOpacity
          onPress={handleBack}
          style={s.headerSide}
          accessibilityLabel="Go back"
        >
          <Text style={s.back}>← BACK</Text>
        </TouchableOpacity>
        <Text style={s.title}>{day.toUpperCase()}</Text>
        <View style={[s.headerSide, s.headerSideRight]}>
          {isEditing ? (
            <PrimaryButton
              label={isSaving ? "SAVING…" : "SAVE"}
              onPress={() => void handleSave()}
              disabled={saveDisabled}
              testID="day-setup-save"
              compact
              fullWidth={false}
            />
          ) : hasPlan ? (
            <TouchableOpacity onPress={enterEdit} testID="day-setup-edit">
              <Text style={s.edit}>EDIT</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={s.sectionLabel}>DAY TYPE</Text>
        <View style={s.typeRow}>
          {DAY_TYPES.map((t) => {
            const active = !showEmptyState && type === t.value;
            return (
              <TouchableOpacity
                key={t.value}
                style={[s.typeBtn, active && s.typeBtnActive]}
                onPress={() => {
                  if (!isEditing) return;
                  setType(t.value);
                  if (t.value === "rest") {
                    setFocuses([]);
                    setExercises([]);
                    setShowExPicker(false);
                    setShowTemplatePicker(false);
                    closeFocusPicker();
                  }
                }}
                activeOpacity={isEditing ? 0.7 : 1}
                disabled={!isEditing}
              >
                <Text style={s.typeEmoji}>{t.emoji}</Text>
                <Text
                  style={[s.typeBtnText, active && s.typeBtnTextActive]}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {showEmptyState ? (
          <View style={s.emptyState} testID="day-setup-empty">
            <View style={s.emptyIconWrap}>
              <Ionicons
                name="clipboard-outline"
                size={28}
                color={colors.amber}
              />
            </View>
            <Text style={s.emptyTitle}>No plan set for this day</Text>
            <Text style={s.emptySub}>Tap Set up to get started</Text>
            <PrimaryButton
              label="SET UP THIS DAY"
              onPress={openSetupIntro}
              testID="day-setup-setup"
              style={{ marginTop: 4 }}
            />
          </View>
        ) : (
          <>
            {!isRest && (
              <>
                <Text style={s.sectionLabel}>FOCUS · SELECT ONE OR MORE</Text>

                {focuses.length > 0 && (
                  <View style={s.focusChipRow}>
                    {focuses.map((f) => (
                      <View key={f} style={s.focusChip}>
                        <Text style={s.focusChipText}>
                          {getCategoryDisplayLabel(f)}
                        </Text>
                        {isEditing && (
                          <TouchableOpacity
                            onPress={() =>
                              applyFocusChange(toggleFocus(focuses, f))
                            }
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <Text style={s.focusChipRemove}>✕</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    ))}
                  </View>
                )}

                {isEditing && (
                  <View ref={focusBtnRef} collapsable={false}>
                    <TouchableOpacity
                      style={s.focusBtn}
                      onPress={() => {
                        if (showFocusPicker) {
                          closeFocusPicker();
                        } else {
                          openFocusPicker();
                        }
                      }}
                      activeOpacity={0.7}
                      testID="day-setup-focus-trigger"
                    >
                      <Text
                        style={[
                          s.focusBtnText,
                          focuses.length === 0 && s.placeholder,
                        ]}
                      >
                        {focuses.length === 0
                          ? "Select focus areas..."
                          : "Add or change focus"}
                      </Text>
                      <Text style={s.chevron}>
                        {showFocusPicker ? "▲" : "▼"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                {!isEditing && focuses.length === 0 && (
                  <Text style={s.focusEmpty}>No focus set</Text>
                )}

                <View style={s.exercisesBlock}>
                  <Text style={s.sectionLabel}>EXERCISES</Text>

                  {exercises.length === 0 && (
                    <View style={s.exEmpty}>
                      <Text style={s.exEmptyText}>
                        {focuses.length === 0
                          ? "Select a focus to add exercises"
                          : "No exercises added yet"}
                      </Text>
                    </View>
                  )}
                  {exercises.map((ex, i) => (
                    <View key={ex.name} style={s.exCard}>
                      <View style={s.exCardTop}>
                        <Text style={s.exName}>{ex.name}</Text>
                        <View style={s.exCardTopRight}>
                          <ExerciseInfoButton
                            onPress={() => openInfo(ex.name)}
                          />
                          {isEditing && (
                            <RemoveButton onPress={() => removeExercise(i)} />
                          )}
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              </>
            )}

            {isRest && (
              <View style={s.restCard}>
                <Text style={s.restEmoji}>😴</Text>
                <Text style={s.restTitle}>REST DAY</Text>
                <Text style={s.restSub}>
                  Recovery is part of the process. Walk, stretch, sleep well.
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {showAddFooter ? (
        <View
          style={[
            s.footer,
            {
              paddingBottom: Math.max(
                insets.bottom,
                Platform.OS === "ios" ? 8 : 16,
              ),
            },
          ]}
        >
          <TouchableOpacity
            style={[s.addExBtn, !canAddExercises && s.addExBtnDisabled]}
            onPress={() => {
              if (!canAddExercises) return;
              setShowTemplatePicker(false);
              setShowExPicker(true);
            }}
            disabled={!canAddExercises}
            testID="day-setup-add-exercise"
            accessibilityState={{ disabled: !canAddExercises }}
          >
            <Text
              style={[
                s.addExBtnText,
                !canAddExercises && s.addExBtnTextDisabled,
              ]}
            >
              + Add Exercise
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.fromTemplateBtn, !canAddExercises && s.addExBtnDisabled]}
            onPress={() => {
              if (!canAddExercises) return;
              setShowExPicker(false);
              setShowTemplatePicker(true);
            }}
            disabled={!canAddExercises}
            testID="day-setup-from-template"
            accessibilityState={{ disabled: !canAddExercises }}
          >
            <Text
              style={[
                s.fromTemplateBtnText,
                !canAddExercises && s.addExBtnTextDisabled,
              ]}
            >
              From template
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <Modal
        visible={showSetupIntro}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSetupIntro(false)}
        testID="day-setup-intro-modal"
      >
        <Pressable
          style={s.introOverlay}
          onPress={() => setShowSetupIntro(false)}
          testID="day-setup-intro-overlay"
        >
          <Pressable style={s.introCard} onPress={(e) => e.stopPropagation()}>
            <View style={s.introIconWrap}>
              <Ionicons name="flame-outline" size={26} color={colors.amber} />
            </View>
            <Text style={s.introTitle}>Set up this day</Text>
            <Text style={s.introBody}>
              First select a focus for the day, then choose the exercises you
              want to train.
            </Text>
            <View style={s.introActions}>
              <TouchableOpacity
                style={s.introCancelBtn}
                onPress={() => setShowSetupIntro(false)}
                testID="day-setup-intro-cancel"
              >
                <Text style={s.introCancelText}>Not now</Text>
              </TouchableOpacity>
              <PrimaryButton
                label="Continue"
                onPress={continueFromIntro}
                testID="day-setup-intro-continue"
                fullWidth={false}
                style={{ flex: 1.15 }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={showFocusPicker && focusDropdownLayout != null}
        transparent
        animationType="fade"
        onRequestClose={closeFocusPicker}
        testID="day-setup-focus-modal"
      >
        <View style={s.focusOverlayRoot} pointerEvents="box-none">
          <Pressable
            style={s.focusBackdrop}
            onPress={closeFocusPicker}
            testID="day-setup-focus-backdrop"
          />
          {focusDropdownLayout ? (
            <View
              style={[
                s.focusDropdown,
                {
                  top: focusDropdownLayout.y,
                  left: focusDropdownLayout.x,
                  width: focusDropdownLayout.width,
                },
              ]}
              testID="day-setup-focus-dropdown"
            >
              <ScrollView
                style={s.focusDropdownList}
                contentContainerStyle={s.focusDropdownListContent}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator
                bounces={false}
                testID="day-setup-focus-list"
              >
                {EXERCISE_CATEGORIES.map((cat) => {
                  const selected = focuses.includes(cat);
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[s.focusOption, selected && s.focusOptionActive]}
                      onPress={() =>
                        applyFocusChange(toggleFocus(focuses, cat))
                      }
                    >
                      <Text
                        style={[
                          s.focusOptionText,
                          selected && s.focusOptionTextActive,
                        ]}
                      >
                        {getCategoryDisplayLabel(cat)}
                      </Text>
                      {selected ? <Text style={s.focusCheck}>✓</Text> : null}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              <TouchableOpacity
                style={s.focusDone}
                onPress={closeFocusPicker}
                testID="day-setup-focus-done"
              >
                <Text style={s.focusDoneText}>DONE</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </Modal>

      <TemplateExercisePicker
        visible={showExPicker}
        onClose={() => setShowExPicker(false)}
        onAddSelected={addExercises}
        addedExercises={exercises.map((exercise) => exercise.name)}
        exercisePool={focusExercisePool}
        categoryFilters={focuses}
      />

      <DaySetupTemplateSheet
        visible={showTemplatePicker}
        onClose={() => setShowTemplatePicker(false)}
        onSelectTemplate={addFromTemplate}
        dayFocuses={focuses}
      />

      <ExerciseInfoSheet exerciseName={exerciseName} onClose={closeInfo} />
    </SafeAreaView>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
    loading: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    loadingText: {
      fontFamily: fonts.mono,
      fontSize: 11,
      color: colors.muted,
      letterSpacing: 2,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: spacing.screenPadding,
      paddingTop: 12,
      paddingBottom: 8,
    },
    headerSide: {
      minWidth: 72,
    },
    headerSideRight: {
      alignItems: "flex-end",
    },
    back: {
      fontFamily: fonts.display,
      fontSize: 14,
      color: colors.muted,
      letterSpacing: 1,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 24,
      color: colors.text,
      letterSpacing: 2,
    },
    edit: {
      fontFamily: fonts.display,
      fontSize: 16,
      color: colors.amber,
      letterSpacing: 1,
    },
    footer: {
      paddingHorizontal: spacing.screenPadding,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.background,
    },
    scroll: {
      padding: spacing.screenPadding,
      paddingBottom: 28,
      flexGrow: 1,
    },
    sectionLabel: {
      fontFamily: fonts.body,
      fontSize: 10,
      color: colors.muted,
      letterSpacing: 2,
      marginBottom: 8,
      marginTop: 20,
    },
    typeRow: {
      flexDirection: "row",
      gap: 8,
    },
    typeBtn: {
      flex: 1,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingVertical: 14,
      paddingHorizontal: 8,
      alignItems: "center",
      gap: 6,
    },
    typeBtnActive: {
      backgroundColor: colors.amber + "22",
      borderColor: colors.amber,
    },
    typeEmoji: {
      fontSize: 22,
    },
    typeBtnText: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
    },
    typeBtnTextActive: {
      color: colors.amber,
      fontFamily: fonts.bodyMedium,
    },
    emptyState: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 24,
      paddingTop: 48,
      paddingBottom: 32,
    },
    emptyIconWrap: {
      width: 56,
      height: 56,
      borderRadius: radius.md,
      backgroundColor: colors.amberDim,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 16,
    },
    emptyTitle: {
      fontFamily: fonts.bodySemi,
      fontSize: 17,
      color: colors.text,
      textAlign: "center",
      marginBottom: 6,
    },
    emptySub: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.muted,
      textAlign: "center",
      marginBottom: 24,
    },
    focusBtn: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: 14,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 8,
    },
    focusChipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
      marginBottom: 4,
    },
    focusChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: colors.amber + "22",
      borderWidth: 1,
      borderColor: colors.amber + "66",
      borderRadius: 20,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    focusChipText: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.amber,
    },
    focusChipRemove: {
      color: colors.muted,
      fontSize: 12,
    },
    focusEmpty: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.muted,
      paddingVertical: 8,
    },
    focusBtnText: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.text,
    },
    placeholder: {
      color: colors.muted,
    },
    chevron: {
      color: colors.muted,
      fontSize: 10,
    },
    focusOverlayRoot: {
      flex: 1,
    },
    focusBackdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: "transparent",
    },
    focusDropdown: {
      position: "absolute",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      overflow: "hidden",
      maxHeight: FOCUS_DROPDOWN_MAX_HEIGHT,
      ...Platform.select({
        ios: {
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.2,
          shadowRadius: 16,
        },
        android: {
          elevation: 12,
        },
        default: {},
      }),
    },
    focusDropdownList: {
      maxHeight: FOCUS_DROPDOWN_MAX_HEIGHT - 52,
    },
    focusDropdownListContent: {
      flexGrow: 0,
    },
    focusOption: {
      padding: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    focusOptionActive: {
      backgroundColor: colors.amber + "22",
    },
    focusOptionText: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.muted,
    },
    focusOptionTextActive: {
      color: colors.amber,
    },
    focusCheck: {
      color: colors.amber,
      fontSize: 14,
      fontFamily: fonts.bodyMedium,
    },
    focusDone: {
      padding: 14,
      alignItems: "center",
      backgroundColor: colors.amber + "11",
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    focusDoneText: {
      fontFamily: fonts.display,
      fontSize: 14,
      color: colors.amber,
      letterSpacing: 1,
    },
    exercisesBlock: {
      zIndex: 1,
    },
    introOverlay: {
      flex: 1,
      backgroundColor: colors.bgOverlay,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: spacing.screenPadding,
    },
    introCard: {
      width: "100%",
      maxWidth: 340,
      backgroundColor: colors.surface,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 22,
      paddingTop: 26,
      paddingBottom: 18,
      alignItems: "center",
      ...Platform.select({
        ios: {
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 12 },
          shadowOpacity: 0.18,
          shadowRadius: 24,
        },
        android: {
          elevation: 8,
        },
        default: {},
      }),
    },
    introIconWrap: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.amberDim,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 16,
    },
    introTitle: {
      fontFamily: fonts.bodySemi,
      fontSize: 18,
      color: colors.text,
      textAlign: "center",
      marginBottom: 8,
    },
    introBody: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.subtext,
      textAlign: "center",
      marginBottom: 22,
    },
    introActions: {
      flexDirection: "row",
      gap: 10,
      width: "100%",
    },
    introCancelBtn: {
      flex: 1,
      borderRadius: radius.lg,
      paddingVertical: 14,
      alignItems: "center",
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.border,
    },
    introCancelText: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: colors.text,
    },
    exEmpty: {
      padding: 20,
      borderRadius: radius.md,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: colors.border,
      alignItems: "center",
    },
    exEmptyText: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
    },
    exCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: 14,
      marginBottom: 8,
    },
    exCardTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    exName: {
      fontFamily: fonts.bodyMedium,
      fontSize: 14,
      color: colors.text,
      flex: 1,
    },
    addExBtn: {
      borderWidth: 1.5,
      borderStyle: "dashed",
      borderColor: colors.amber,
      borderRadius: radius.lg,
      paddingVertical: 14,
      alignItems: "center",
    },
    addExBtnDisabled: {
      borderColor: colors.border,
      opacity: 0.55,
    },
    addExBtnText: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.amber,
    },
    addExBtnTextDisabled: {
      color: colors.muted,
    },
    fromTemplateBtn: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.lg,
      paddingVertical: 14,
      alignItems: "center",
      marginTop: 8,
    },
    fromTemplateBtnText: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.text,
    },
    restCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: 30,
      alignItems: "center",
      marginTop: 20,
    },
    restEmoji: {
      fontSize: 40,
      marginBottom: 12,
    },
    restTitle: {
      fontFamily: fonts.display,
      fontSize: 24,
      color: colors.muted,
      letterSpacing: 2,
      marginBottom: 8,
    },
    restSub: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
      textAlign: "center",
      lineHeight: 20,
    },
    exCardTopRight: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
  });
}
