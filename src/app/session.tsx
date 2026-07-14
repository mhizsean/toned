import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Keyboard,
  Platform,
  Dimensions,
  LayoutAnimation,
  UIManager,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useState, useEffect, useRef, useCallback } from "react";
import { ColorScheme, fonts } from "../constants/theme";
import { useWorkoutStore } from "../store/workoutStore";
import { SafeAreaView } from "react-native-safe-area-context";
import ExercisePicker from "../components/ExercisePicker";
import DurationPickerSheet from "../components/DurationPickerSheet";
import WeightPickerSheet from "../components/WeightPickerSheet";
import { useTheme } from "../context/ThemeContext";
import { useMemo } from "react";
import ExerciseInfoButton from "../components/ExerciseInfoButton";
import RemoveButton from "../components/RemoveButton";
import ExerciseInfoSheet from "../components/ExerciseInfoSheet";
import { useExerciseInfoSheet } from "../hooks/useExerciseInfoSheet";
import { pluralize } from "../utils/text";
import { getTopReps, getTopWeight } from "../utils/formatWorkout";
import { formatDuration } from "../utils/formatDuration";
import { findExercise, isTimedExercise } from "../utils/exerciseCatalogue";
import { confirmDestructive } from "../utils/alerts";
import {
  parseSetInputs,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
} from "../utils/setInput";
import { formatWeightLabel } from "../utils/weightOptions";
import SessionTimerHeader from "../components/SessionTimerHeader";
import ExerciseIllustrationPanel from "../components/ExerciseIllustrationPanel";
import RestTimerBanner from "../components/RestTimerBanner";
import { useSessionTimer } from "../hooks/useSessionTimer";
import { useRestTimer } from "../hooks/useRestTimer";
import { DEFAULT_REST_SECONDS } from "../utils/restTimer";
import {
  formatLastSessionSet,
  getLastExerciseSet,
} from "../utils/lastExercisePerformance";
import { WorkoutSet } from "../types";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

function animateExerciseCards() {
  LayoutAnimation.configureNext({
    duration: 280,
    create: {
      type: LayoutAnimation.Types.easeInEaseOut,
      property: LayoutAnimation.Properties.opacity,
    },
    update: {
      type: LayoutAnimation.Types.easeInEaseOut,
    },
    delete: {
      type: LayoutAnimation.Types.easeInEaseOut,
      property: LayoutAnimation.Properties.opacity,
    },
  });
}

function resolveDraftSet(
  weightStr: string,
  repsStr: string,
  timed: boolean,
  hint: WorkoutSet | null,
): WorkoutSet | null {
  const parsed = parseSetInputs(weightStr, repsStr, timed);
  if (parsed) return parsed;
  if (!hint) return null;
  const w = weightStr || (timed ? "" : String(hint.weight));
  const r = repsStr || String(hint.reps);
  return parseSetInputs(w, r, timed);
}

export default function SessionScreen() {
  const {
    activeSession,
    sessions,
    addExercise,
    addSet,
    removeSet,
    finishSession,
    discardSession,
    pauseSessionTimer,
    resumeSessionTimer,
    libraryExercises,
  } = useWorkoutStore();
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const scrollRef = useRef<ScrollView>(null);
  const scrollOffsetY = useRef(0);
  const inputRowRefs = useRef<Record<number, View | null>>({});
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [focusedExIdx, setFocusedExIdx] = useState<number | null>(null);
  const { exerciseName, openInfo, closeInfo } = useExerciseInfoSheet();
  const [expandedEx, setExpandedEx] = useState<number | null>(null);
  const [inputs, setInputs] = useState<
    Record<number, { w: string; r: string }>
  >({});
  const [showPicker, setShowPicker] = useState(false);
  const [durationPickerExIdx, setDurationPickerExIdx] = useState<number | null>(
    null,
  );
  const [weightPickerExIdx, setWeightPickerExIdx] = useState<number | null>(
    null,
  );
  const elapsedSeconds = useSessionTimer(activeSession);
  const restTimer = useRestTimer(DEFAULT_REST_SECONDS);

  useEffect(() => {
    if (!activeSession) {
      router.replace("/");
      return;
    }
  }, [activeSession]);

  useFocusEffect(
    useCallback(() => {
      const session = useWorkoutStore.getState().activeSession;
      if (session?.timerStatus === "paused") {
        resumeSessionTimer();
      }
    }, [resumeSessionTimer]),
  );

  useEffect(() => {
    setExpandedEx(null);
    setInputs({});
    setDurationPickerExIdx(null);
    setWeightPickerExIdx(null);
    setShowPicker(false);
    restTimer.skip();
  }, [activeSession?.id]);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
      setFocusedExIdx(null);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const scrollInputIntoView = (exIdx: number) => {
    const target = inputRowRefs.current[exIdx];
    if (!target || keyboardHeight <= 0) return;

    setTimeout(
      () => {
        target.measureInWindow((_x, y, _width, height) => {
          const windowHeight = Dimensions.get("window").height;
          const visibleBottom = windowHeight - keyboardHeight - 16;
          const inputBottom = y + height;

          if (inputBottom > visibleBottom) {
            scrollRef.current?.scrollTo({
              y: scrollOffsetY.current + (inputBottom - visibleBottom),
              animated: true,
            });
          }
        });
      },
      Platform.OS === "ios" ? 50 : 100,
    );
  };

  useEffect(() => {
    if (focusedExIdx != null && keyboardHeight > 0) {
      scrollInputIntoView(focusedExIdx);
    }
  }, [focusedExIdx, keyboardHeight]);

  const handleInputFocus = (exIdx: number) => {
    setFocusedExIdx(exIdx);
    if (keyboardHeight > 0) {
      scrollInputIntoView(exIdx);
    }
  };

  if (!activeSession) {
    return null;
  }

  const handleAddSet = (exIdx: number) => {
    const exercise = activeSession.exercises[exIdx];
    const exerciseInfo = findExercise(exercise.name);
    const timed = isTimedExercise(exerciseInfo);
    const { w = "", r = "" } = inputs[exIdx] || {};
    const lastSessionSet = getLastExerciseSet(sessions, exercise.name);
    const hint =
      exercise.sets.length > 0
        ? exercise.sets[exercise.sets.length - 1]
        : lastSessionSet;
    const set = resolveDraftSet(w, r, timed, hint);
    if (!set) return false;
    addSet(exIdx, set);
    setInputs((prev) => ({ ...prev, [exIdx]: { w: "", r: "" } }));
    restTimer.start();
    return true;
  };

  const hasLoggedSets = activeSession.exercises.some(
    (ex) => ex.sets.length > 0,
  );
  const unfinishedNames = activeSession.exercises
    .filter((ex) => ex.sets.length === 0)
    .map((ex) => ex.name);

  const leaveForLater = () => {
    restTimer.skip();
    pauseSessionTimer();
    router.replace("/");
  };

  const saveSession = async () => {
    restTimer.skip();
    await finishSession();
    router.replace("/");
  };

  const handleFinish = () => {
    if (!hasLoggedSets) {
      Alert.alert(
        "Nothing logged yet",
        "You haven't recorded any sets. Discard this session instead?",
        [
          { text: "Keep going", style: "cancel" },
          {
            text: "Discard",
            style: "destructive",
            onPress: () => {
              discardSession();
              router.replace("/");
            },
          },
        ],
      );
      return;
    }

    const incompleteNote =
      unfinishedNames.length > 0
        ? unfinishedNames.length <= 3
          ? `You still have sets to log for ${unfinishedNames.join(", ")}. `
          : `You still have sets to log for ${unfinishedNames.slice(0, 3).join(", ")} +${unfinishedNames.length - 3} more. `
        : "";

    Alert.alert(
      "Leave session?",
      `${incompleteNote}Continue later and pick up where you left off, or save your logged sets to history.`,
      [
        { text: "Keep going", style: "cancel" },
        { text: "Continue later", onPress: leaveForLater },
        { text: "Save session", onPress: saveSession },
      ],
    );
  };

  const handleDiscard = () => {
    confirmDestructive({
      title: "Discard Session",
      message:
        "Are you sure you want to discard your session? This cannot be undone.",
      confirmLabel: "Discard",
      cancelLabel: "Cancel",
      onConfirm: () => {
        restTimer.skip();
        discardSession();
        router.replace("/");
      },
    });
  };

  const handleLogSet = (exIdx: number) => {
    handleAddSet(exIdx);
  };

  /** Commit the draft set (if any) and collapse the card. */
  const handleLogWorkout = (exIdx: number) => {
    const exercise = activeSession.exercises[exIdx];
    const exerciseInfo = findExercise(exercise.name);
    const timed = isTimedExercise(exerciseInfo);
    const { w = "", r = "" } = inputs[exIdx] || {};
    const lastSessionSet = getLastExerciseSet(sessions, exercise.name);
    const hint =
      exercise.sets.length > 0
        ? exercise.sets[exercise.sets.length - 1]
        : lastSessionSet;
    const canCommit = resolveDraftSet(w, r, timed, hint) != null;
    const hasSets = exercise.sets.length > 0;

    if (canCommit) {
      handleAddSet(exIdx);
    } else if (!hasSets) {
      return;
    }

    animateExerciseCards();
    setExpandedEx(null);
  };

  const toggleExerciseCard = (exIdx: number) => {
    animateExerciseCards();
    setExpandedEx((current) => (current === exIdx ? null : exIdx));
  };

  return (
    <SafeAreaView style={s.safe}>
      <SessionTimerHeader
        elapsedSeconds={elapsedSeconds}
        live={activeSession.timerStatus === "running"}
        onDiscard={handleDiscard}
      />
      {restTimer.active ? (
        <RestTimerBanner
          remainingSeconds={restTimer.remainingSeconds}
          totalSeconds={restTimer.totalSeconds}
          onSkip={restTimer.skip}
        />
      ) : null}
      <View style={s.flex}>
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          onScroll={(event) => {
            scrollOffsetY.current = event.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
          contentContainerStyle={[
            s.scroll,
            {
              paddingBottom: keyboardHeight > 0 ? keyboardHeight + 24 : 20,
            },
          ]}
        >
          {activeSession.exercises.map((ex, exIdx) => {
            const isOpen = expandedEx === exIdx;
            const inp = inputs[exIdx] || { w: "", r: "" };
            const exerciseInfo = findExercise(ex.name);
            const timed = isTimedExercise(exerciseInfo);
            const sessionMax = timed
              ? getTopReps(ex.sets)
              : getTopWeight(ex.sets);
            const lastSessionSet = getLastExerciseSet(sessions, ex.name);
            const draftHint =
              ex.sets.length > 0
                ? ex.sets[ex.sets.length - 1]
                : lastSessionSet;
            const canLogSet =
              resolveDraftSet(inp.w, inp.r, timed, draftHint) != null;
            const progressDenom = Math.max(ex.sets.length, 1);
            const progressNumer = Math.min(ex.sets.length, progressDenom);
            const muscleLine =
              exerciseInfo?.muscles?.slice(0, 3).join(", ") ??
              exerciseInfo?.category ??
              "";
            const tags = [
              exerciseInfo?.equipment,
              exerciseInfo?.category,
              timed ? "Seconds" : "Reps",
              ...(exerciseInfo?.tags ?? []),
            ].filter(Boolean) as string[];
            const weightPlaceholder = draftHint
              ? formatWeightLabel(draftHint.weight)
              : "—";
            const repsPlaceholder = draftHint
              ? timed
                ? formatDuration(draftHint.reps)
                : String(draftHint.reps)
              : "—";
            const lastSessionLabel = lastSessionSet
              ? formatLastSessionSet(
                  lastSessionSet,
                  timed,
                  exerciseInfo?.repLabel,
                )
              : null;

            return (
              <View
                key={`${ex.name}-${exIdx}`}
                style={[s.exCard, isOpen ? s.exCardOpen : s.exCardCollapsed]}
              >
                <View
                  style={[
                    s.exCardHeader,
                    !isOpen && s.exCardHeaderCollapsed,
                  ]}
                >
                  <TouchableOpacity
                    style={s.exCardHeaderLeft}
                    onPress={() => toggleExerciseCard(exIdx)}
                    activeOpacity={1}
                  >
                    <Text style={s.exName}>{ex.name}</Text>
                    <Text style={s.exMeta}>
                      {muscleLine ||
                        (ex.sets.length > 0
                          ? timed
                            ? `${pluralize(ex.sets.length, "set")} · top ${sessionMax != null ? formatDuration(sessionMax) : "—"}`
                            : `${pluralize(ex.sets.length, "set")} · top ${sessionMax ?? "—"}kg`
                          : "No sets yet")}
                    </Text>
                  </TouchableOpacity>
                  <View style={s.exCardHeaderRight}>
                    <ExerciseInfoButton onPress={() => openInfo(ex.name)} />
                    <Text
                      style={[
                        s.progressCount,
                        !isOpen &&
                          ex.sets.length > 0 &&
                          s.progressCountActive,
                      ]}
                    >
                      {!isOpen && ex.sets.length > 0 ? "✓ " : ""}
                      {progressNumer}/{progressDenom}
                    </Text>
                    <TouchableOpacity
                      onPress={() => toggleExerciseCard(exIdx)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      activeOpacity={1}
                    >
                      <Text
                        style={[s.chevron, !isOpen && s.chevronCollapsed]}
                      >
                        {isOpen ? "▲" : "▾"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {isOpen && (
                  <View style={s.exCardBody}>
                    {tags.length > 0 ? (
                      <View style={s.tagRow}>
                        {tags.map((tag) => (
                          <View key={`${ex.name}-${tag}`} style={s.tag}>
                            <Text style={s.tagText}>{tag}</Text>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    <ExerciseIllustrationPanel exerciseName={ex.name} />

                    {lastSessionLabel ? (
                      <Text style={s.lastSessionLine} testID={`last-session-${exIdx}`}>
                        LAST SESSION{"  "}
                        {lastSessionLabel}
                      </Text>
                    ) : null}

                    <View style={s.setTableHeader}>
                      <Text style={[s.setHeaderCell, s.setColSet]}>SET</Text>
                      {!timed ? (
                        <Text style={[s.setHeaderCell, s.setColGrow]}>KG</Text>
                      ) : null}
                      <Text style={[s.setHeaderCell, s.setColGrow]}>
                        {timed ? "TIME" : "REPS"}
                      </Text>
                      <Text style={[s.setHeaderCell, s.setColCheck]}>✓</Text>
                      <View style={s.removeSpacer} />
                    </View>

                    {ex.sets.map((set, sIdx) => (
                      <View
                        key={`${ex.name}-set-${sIdx}`}
                        style={[s.setRow, s.setRowComplete]}
                      >
                        <Text style={[s.setNum, s.setColSet]}>{sIdx + 1}</Text>
                        {!timed ? (
                          <View style={[s.pillField, s.pillFieldComplete]}>
                            <Text style={s.pillValue}>{set.weight}</Text>
                          </View>
                        ) : null}
                        <View style={[s.pillField, s.pillFieldComplete]}>
                          <Text style={s.pillValue}>
                            {timed ? formatDuration(set.reps) : set.reps}
                          </Text>
                        </View>
                        <View style={s.checkWrap}>
                          <View style={[s.radio, s.radioChecked]}>
                            <Text style={s.radioCheckMark}>✓</Text>
                          </View>
                        </View>
                        <RemoveButton
                          size={14}
                          onPress={() => removeSet(exIdx, sIdx)}
                        />
                      </View>
                    ))}

                    <View
                      ref={(node) => {
                        inputRowRefs.current[exIdx] = node;
                      }}
                      style={s.setRow}
                    >
                      <Text style={[s.setNum, s.setColSet]}>
                        {ex.sets.length + 1}
                      </Text>
                      {!timed ? (
                        <View style={s.pillField}>
                          <TextInput
                            style={s.pillInput}
                            placeholder={weightPlaceholder}
                            placeholderTextColor={colors.muted}
                            keyboardType="decimal-pad"
                            value={inp.w}
                            testID={`set-weight-${exIdx}`}
                            accessibilityLabel="kg"
                            onFocus={() => handleInputFocus(exIdx)}
                            onChangeText={(v) =>
                              setInputs((p) => ({
                                ...p,
                                [exIdx]: {
                                  ...inp,
                                  w: sanitizeDecimalInput(v),
                                },
                              }))
                            }
                          />
                          <TouchableOpacity
                            style={s.weightPickerBtn}
                            onPress={() => setWeightPickerExIdx(exIdx)}
                            accessibilityLabel="Pick weight"
                            hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
                          >
                            <Text style={s.weightPickerBtnText}>▼</Text>
                          </TouchableOpacity>
                        </View>
                      ) : null}
                      {timed ? (
                        <TouchableOpacity
                          style={s.pillField}
                          onPress={() => setDurationPickerExIdx(exIdx)}
                          activeOpacity={0.8}
                          accessibilityLabel="add time"
                        >
                          <Text
                            style={[
                              s.pillValue,
                              !inp.r && s.pillPlaceholder,
                            ]}
                          >
                            {inp.r
                              ? formatDuration(parseInt(inp.r, 10))
                              : repsPlaceholder}
                          </Text>
                        </TouchableOpacity>
                      ) : (
                        <TextInput
                          style={s.pillInputSolo}
                          placeholder={repsPlaceholder}
                          placeholderTextColor={colors.muted}
                          keyboardType="numeric"
                          value={inp.r}
                          testID={`set-reps-${exIdx}`}
                          accessibilityLabel={
                            exerciseInfo?.repLabel ?? "reps"
                          }
                          onFocus={() => handleInputFocus(exIdx)}
                          onChangeText={(v) =>
                            setInputs((p) => ({
                              ...p,
                              [exIdx]: {
                                ...inp,
                                r: sanitizeIntegerInput(v),
                              },
                            }))
                          }
                        />
                      )}
                      <TouchableOpacity
                        style={s.checkWrap}
                        onPress={() => handleLogSet(exIdx)}
                        disabled={!canLogSet}
                        accessibilityLabel={`log-set-check-${exIdx}`}
                        accessibilityRole="button"
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <View
                          style={[
                            s.radio,
                            s.radioInteractive,
                            canLogSet && s.radioReady,
                          ]}
                        />
                      </TouchableOpacity>
                      <View style={s.removeSpacer} />
                    </View>

                    <TouchableOpacity
                      style={[
                        s.logWorkoutBtn,
                        !canLogSet &&
                          ex.sets.length === 0 &&
                          s.logWorkoutBtnDisabled,
                      ]}
                      onPress={() => handleLogWorkout(exIdx)}
                      disabled={!canLogSet && ex.sets.length === 0}
                      testID={`log-workout-${exIdx}`}
                    >
                      <Text
                        style={[
                          s.logWorkoutBtnText,
                          !canLogSet &&
                            ex.sets.length === 0 &&
                            s.logWorkoutBtnTextDisabled,
                        ]}
                      >
                        LOG WORKOUT
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })}

          {keyboardHeight === 0 && (
            <>
              <TouchableOpacity
                style={s.addExBtn}
                onPress={() => setShowPicker(true)}
              >
                <Text style={s.addExBtnText}>+ Add exercise</Text>
              </TouchableOpacity>

              {activeSession.exercises.length > 0 && (
                <TouchableOpacity style={s.finishBtn} onPress={handleFinish}>
                  <Text style={s.finishBtnText}>FINISH SESSION ✓</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </ScrollView>
      </View>
      <ExercisePicker
        visible={showPicker}
        onClose={() => setShowPicker(false)}
        onSelect={(name) => {
          addExercise(name);
          setExpandedEx(activeSession.exercises.length);
        }}
        addedExercises={activeSession.exercises.map((ex) => ex.name)}
        exercisePool={libraryExercises}
      />

      <ExerciseInfoSheet exerciseName={exerciseName} onClose={closeInfo} />

      <DurationPickerSheet
        visible={durationPickerExIdx != null}
        initialSeconds={
          durationPickerExIdx != null
            ? parseInt(inputs[durationPickerExIdx]?.r || "0", 10)
            : 0
        }
        onClose={() => setDurationPickerExIdx(null)}
        onConfirm={(seconds) => {
          if (durationPickerExIdx == null) return;
          setInputs((prev) => ({
            ...prev,
            [durationPickerExIdx]: {
              ...prev[durationPickerExIdx],
              w: "",
              r: String(seconds),
            },
          }));
        }}
      />
      <WeightPickerSheet
        visible={weightPickerExIdx != null}
        initialWeight={
          weightPickerExIdx != null
            ? parseFloat(inputs[weightPickerExIdx]?.w || "0") || 0
            : 0
        }
        onClose={() => setWeightPickerExIdx(null)}
        onConfirm={(weight) => {
          if (weightPickerExIdx == null) return;
          setInputs((prev) => ({
            ...prev,
            [weightPickerExIdx]: {
              ...prev[weightPickerExIdx],
              w: formatWeightLabel(weight),
            },
          }));
        }}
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
    flex: {
      flex: 1,
    },
    scroll: {
      padding: 20,
      paddingTop: 10,
    },
    exCard: {
      backgroundColor: colors.surface,
      marginBottom: 10,
      overflow: "hidden",
    },
    exCardOpen: {
      borderWidth: 1,
      borderColor: colors.amber + "55",
      borderRadius: 8,
    },
    exCardCollapsed: {
      borderLeftWidth: 3,
      borderLeftColor: colors.amber + "80",
      borderRadius: 16,
    },
    exCardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      padding: 14,
      gap: 8,
    },
    exCardHeaderCollapsed: {
      paddingTop: 14,
      paddingBottom: 14,
      paddingLeft: 14,
      paddingRight: 16,
      gap: 10,
    },
    exCardHeaderLeft: {
      flex: 1,
    },
    exCardHeaderRight: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    exName: {
      fontFamily: fonts.bodyMedium,
      fontSize: 14,
      color: colors.text,
    },
    exMeta: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.muted,
      marginTop: 3,
    },
    progressCount: {
      fontFamily: fonts.mono,
      fontSize: 11,
      color: colors.muted,
    },
    progressCountActive: {
      fontFamily: fonts.monoMedium,
      fontSize: 12,
      color: colors.amber,
    },
    chevron: {
      color: colors.muted,
      fontSize: 10,
    },
    chevronCollapsed: {
      color: colors.subtext,
      fontSize: 16,
      fontFamily: fonts.bodySemi,
      lineHeight: 18,
    },
    tagRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 4,
    },
    tag: {
      borderWidth: 1,
      borderColor: colors.amber,
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 5,
      backgroundColor: colors.activeBanner,
    },
    tagText: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.amber,
    },
    exCardBody: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      padding: 14,
    },
    lastSessionLine: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.muted,
      letterSpacing: 0.6,
      marginBottom: 10,
    },
    setTableHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 8,
      paddingHorizontal: 4,
    },
    setHeaderCell: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.muted,
      letterSpacing: 1,
    },
    setColSet: {
      width: 32,
      textAlign: "center",
    },
    setColGrow: {
      flex: 1,
      textAlign: "center",
    },
    setColCheck: {
      width: 36,
      textAlign: "center",
    },
    setRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.elevated,
      borderRadius: 28,
      paddingVertical: 8,
      paddingHorizontal: 8,
      marginBottom: 8,
      gap: 6,
    },
    setRowComplete: {
      backgroundColor: colors.activeBanner,
    },
    setNum: {
      fontFamily: fonts.mono,
      fontSize: 13,
      color: colors.muted,
      textAlign: "center",
    },
    pillField: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      minHeight: 40,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
      overflow: "hidden",
    },
    pillFieldComplete: {
      backgroundColor: colors.surface,
      borderColor: "transparent",
      justifyContent: "center",
    },
    pillInput: {
      flex: 1,
      paddingVertical: 10,
      paddingHorizontal: 8,
      fontFamily: fonts.monoMedium,
      fontSize: 14,
      color: colors.text,
      textAlign: "center",
    },
    pillInputSolo: {
      flex: 1,
      minHeight: 40,
      paddingVertical: 10,
      paddingHorizontal: 8,
      fontFamily: fonts.monoMedium,
      fontSize: 14,
      color: colors.text,
      textAlign: "center",
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
    },
    pillValue: {
      flex: 1,
      paddingVertical: 10,
      paddingHorizontal: 8,
      fontFamily: fonts.monoMedium,
      fontSize: 14,
      color: colors.text,
      textAlign: "center",
    },
    pillPlaceholder: {
      color: colors.muted,
    },
    weightPickerBtn: {
      paddingHorizontal: 10,
      paddingVertical: 10,
      borderLeftWidth: 1,
      borderLeftColor: colors.border,
    },
    weightPickerBtnText: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.muted,
    },
    checkWrap: {
      width: 36,
      height: 36,
      alignItems: "center",
      justifyContent: "center",
    },
    radio: {
      width: 28,
      height: 28,
      borderRadius: 14,
      borderWidth: 2,
      borderColor: colors.muted,
      backgroundColor: "transparent",
      alignItems: "center",
      justifyContent: "center",
    },
    radioInteractive: {
      borderColor: colors.subtext,
      backgroundColor: colors.surface,
    },
    radioReady: {
      borderColor: colors.amber,
      backgroundColor: colors.amberDim,
    },
    radioChecked: {
      borderColor: colors.amber,
      backgroundColor: colors.amber,
    },
    radioCheckMark: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.background,
      lineHeight: 16,
    },
    removeSpacer: {
      width: 14,
    },
    logWorkoutBtn: {
      backgroundColor: colors.amber,
      borderRadius: 8,
      paddingVertical: 14,
      alignItems: "center",
      marginTop: 8,
    },
    logWorkoutBtnDisabled: {
      opacity: 0.4,
    },
    logWorkoutBtnText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 12,
      color: colors.background,
      letterSpacing: 1.5,
    },
    logWorkoutBtnTextDisabled: {
      color: colors.muted,
    },
    addExBtn: {
      borderWidth: 1,
      borderColor: colors.amber + "66",
      borderStyle: "dashed",
      borderRadius: 8,
      padding: 14,
      alignItems: "center",
      marginBottom: 12,
    },
    addExBtnText: {
      fontFamily: fonts.display,
      fontSize: 16,
      color: colors.amber,
      letterSpacing: 1,
    },
    finishBtn: {
      backgroundColor: colors.amber,
      borderRadius: 8,
      padding: 16,
      alignItems: "center",
    },
    finishBtnText: {
      fontFamily: fonts.display,
      fontSize: 20,
      color: colors.background,
      letterSpacing: 2,
    },
  });
}
