import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Platform,
  Alert,
} from "react-native";
import { useEffect, useMemo, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { goBack, sessionsHref } from "../utils/navigation";
import { Ionicons } from "@expo/vector-icons";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useWorkoutStore } from "../store/workoutStore";
import { libraryItemNames } from "../types/library";
import TemplateExercisePicker from "../components/TemplateExercisePicker";
import PrimaryButton from "../components/PrimaryButton";
import { confirmDestructive, promptSignIn, SIGN_IN_TO_EDIT_TEMPLATE } from "../utils/alerts";
import {
  CARDIO_EFFORT_LABELS,
  CARDIO_PHASES,
  SessionTemplateExercise,
  cardioBlockSeconds,
  cardioProtocolDuration,
  cardioProtocolSeconds,
  createCardioBlock,
  formatCardioClock,
  formatCardioLevel,
  formatSessionTemplateSetReps,
  isCardioTemplate,
  splitCardioClock,
} from "../data/sessionTemplates";
import { useSessionTemplateStore } from "../store/sessionTemplateStore";

type CardioDraft = {
  phase: string;
  minutes: string;
  seconds: string;
  level: string;
  effortLabel: string;
  note: string;
};

export default function EditSessionTemplateScreen() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const { id, fromTab } = useLocalSearchParams<{
    id?: string;
    fromTab?: string;
  }>();
  const templateReturn = {
    pathname: "/session-template" as const,
    params: { id: id ?? "", fromTab },
  };
  const libraryExercises = useWorkoutStore((state) => state.libraryExercises);
  const getTemplate = useSessionTemplateStore((state) => state.getTemplate);
  const saveTemplate = useSessionTemplateStore((state) => state.saveTemplate);
  const template = getTemplate(id);

  const [title, setTitle] = useState(template?.title ?? "");
  const [exercises, setExercises] = useState<SessionTemplateExercise[]>(
    () => template?.exercises.map((exercise) => ({ ...exercise })) ?? [],
  );
  const [machineName, setMachineName] = useState(
    () => template?.exercises[0]?.name ?? "",
  );
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [setsEditIndex, setSetsEditIndex] = useState<number | null>(null);
  const [setsDraft, setSetsDraft] = useState("3");
  const [repsDraft, setRepsDraft] = useState("10");
  const [cardioEditIndex, setCardioEditIndex] = useState<number | null>(null);
  const [cardioDraft, setCardioDraft] = useState<CardioDraft>({
    phase: "Work",
    minutes: "3",
    seconds: "0",
    level: "4",
    effortLabel: "Level",
    note: "",
  });

  const isCardio = template != null && isCardioTemplate(template);

  useEffect(() => {
    if (!template) return;
    setTitle(template.title);
    setExercises(template.exercises.map((exercise) => ({ ...exercise })));
    setMachineName(template.exercises[0]?.name ?? "");
  }, [template?.id]);

  const baseline = useMemo(() => {
    if (!template) return null;
    return JSON.stringify({
      title: template.title,
      machine: template.exercises[0]?.name ?? "",
      exercises: template.exercises,
    });
  }, [template]);

  const current = JSON.stringify({
    title: title.trim(),
    machine: machineName.trim(),
    exercises,
  });
  const isDirty = baseline != null && current !== baseline;
  const protocolClock = formatCardioClock(cardioProtocolSeconds(exercises));

  if (!template) {
    return (
      <SafeAreaView style={s.safe} edges={["top", "bottom"]}>
        <View style={s.topBar}>
          <TouchableOpacity
            style={s.iconBtn}
            onPress={() => goBack("/sessions")}
            testID="edit-template-back"
          >
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>
        <View style={s.missing}>
          <Text style={s.missingTitle}>SESSION NOT FOUND</Text>
        </View>
      </SafeAreaView>
    );
  }

  const leaveEdit = () => {
    if (id) {
      router.replace(templateReturn);
      return;
    }
    router.replace(sessionsHref(typeof fromTab === "string" ? fromTab : undefined));
  };

  const discardAndLeave = () => {
    if (!isDirty) {
      leaveEdit();
      return;
    }
    confirmDestructive({
      title: "Discard changes?",
      message: "You have unsaved edits to this template.",
      confirmLabel: "Discard",
      onConfirm: leaveEdit,
    });
  };

  const moveExercise = (index: number, direction: -1 | 1) => {
    const next = index + direction;
    if (next < 0 || next >= exercises.length) return;
    setExercises((current) => {
      const copy = [...current];
      const [item] = copy.splice(index, 1);
      copy.splice(next, 0, item);
      return copy;
    });
    setSelectedIndex(next);
  };

  const removeExercise = (index: number) => {
    setExercises((current) => current.filter((_, i) => i !== index));
    setSelectedIndex(null);
  };

  const addExercises = (names: string[]) => {
    setExercises((current) => {
      const existing = new Set(current.map((exercise) => exercise.name));
      const next = [...current];
      for (const name of names) {
        if (existing.has(name)) continue;
        next.push({ name, sets: 3, reps: 10 });
        existing.add(name);
      }
      return next;
    });
  };

  const renameMachine = (name: string) => {
    setMachineName(name);
    const trimmed = name.trim();
    if (!trimmed) return;
    setExercises((current) =>
      current.map((exercise) => ({ ...exercise, name: trimmed })),
    );
  };

  const addCardioBlock = () => {
    const source = exercises[exercises.length - 1] ?? exercises[0];
    setExercises((current) => [
      ...current,
      createCardioBlock({
        name: machineName.trim() || source?.name || template.title,
        phase: "Work",
        durationMin: 3,
        level: source?.level ?? 4,
        effortLabel: source?.effortLabel ?? "Level",
      }),
    ]);
  };

  const openSetsEditor = (index: number) => {
    const exercise = exercises[index];
    if (!exercise) return;
    setSetsEditIndex(index);
    setSetsDraft(String(exercise.sets));
    setRepsDraft(String(exercise.reps));
  };

  const applySetsEditor = () => {
    if (setsEditIndex == null) return;
    const sets = Math.max(1, Number.parseInt(setsDraft, 10) || 1);
    const reps = Math.max(1, Number.parseInt(repsDraft, 10) || 1);
    setExercises((current) =>
      current.map((exercise, index) =>
        index === setsEditIndex ? { ...exercise, sets, reps } : exercise,
      ),
    );
    setSetsEditIndex(null);
  };

  const openCardioEditor = (index: number) => {
    const exercise = exercises[index];
    if (!exercise) return;
    const clock = splitCardioClock(cardioBlockSeconds(exercise));
    setCardioEditIndex(index);
    setCardioDraft({
      phase: exercise.phase ?? "Work",
      minutes: String(clock.minutes),
      seconds: String(clock.seconds),
      level: formatCardioLevel(exercise.level ?? 4),
      effortLabel: exercise.effortLabel ?? "Level",
      note: exercise.note ?? "",
    });
  };

  const applyCardioEditor = () => {
    if (cardioEditIndex == null) return;
    const minutes = clampDecimal(cardioDraft.minutes, 0, 45, 1);
    const seconds = clampDecimal(cardioDraft.seconds, 0, 59, 1);
    const durationSec = Math.max(1, minutes * 60 + seconds);
    const level = clampDecimal(cardioDraft.level, 0.5, 20, 0.5);
    const note = cardioDraft.note.trim();
    setExercises((current) =>
      current.map((exercise, index) =>
        index === cardioEditIndex
          ? createCardioBlock({
              ...exercise,
              name: machineName.trim() || exercise.name,
              phase: cardioDraft.phase,
              durationSec,
              level,
              effortLabel: cardioDraft.effortLabel,
              note: note || undefined,
            })
          : exercise,
      ),
    );
    setCardioEditIndex(null);
  };

  const handleSave = async () => {
    if (!promptSignIn(SIGN_IN_TO_EDIT_TEMPLATE)) return;
    if (!title.trim()) {
      Alert.alert("Name required", "Give this template a name.");
      return;
    }
    if (exercises.length === 0) {
      Alert.alert(
        isCardio ? "Add a block" : "Add exercises",
        isCardio
          ? "A cardio session needs at least one timed block."
          : "A template needs at least one exercise.",
      );
      return;
    }

    const machine = machineName.trim();
    const nextExercises = isCardio
      ? exercises.map((exercise) =>
          createCardioBlock({
            ...exercise,
            name: machine || exercise.name,
          }),
        )
      : exercises;

    const updated = {
      ...template,
      title: title.trim(),
      exercises: nextExercises,
      durationMin: isCardio
        ? cardioProtocolDuration(nextExercises)
        : Math.max(template.durationMin, Math.round(nextExercises.length * 2)),
    };
    await saveTemplate(updated);
    router.replace({
      pathname: "/session-template",
      params: { id: template.id, fromTab },
    });
  };

  return (
    <SafeAreaView style={s.safe} edges={["top", "bottom"]}>
      <View style={s.topBar}>
        <TouchableOpacity
          style={s.iconBtn}
          onPress={discardAndLeave}
          testID="edit-template-back"
        >
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={s.topTitle}>
          {isCardio ? "Edit Protocol" : "Edit Template"}
        </Text>
        <View style={s.unsavedWrap} testID="edit-template-unsaved">
          {isDirty ? (
            <>
              <View style={s.unsavedDot} />
              <Text style={s.unsavedText}>Unsaved</Text>
            </>
          ) : (
            <View style={s.unsavedPlaceholder} />
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={s.label}>TEMPLATE NAME</Text>
        <TextInput
          style={s.nameInput}
          value={title}
          onChangeText={setTitle}
          placeholder="Template name"
          placeholderTextColor={colors.muted}
          testID="edit-template-name"
        />

        {isCardio ? (
          <>
            <Text style={s.label}>MACHINE</Text>
            <TextInput
              style={s.nameInput}
              value={machineName}
              onChangeText={renameMachine}
              placeholder="Treadmill, bike, Stairmaster…"
              placeholderTextColor={colors.muted}
              testID="edit-template-machine"
            />

            <View style={s.exercisesHeader}>
              <Text style={s.label}>PROTOCOL</Text>
              <Text style={s.count} testID="edit-template-total">
                {protocolClock} · {exercises.length}
              </Text>
            </View>
          </>
        ) : (
          <View style={s.exercisesHeader}>
            <Text style={s.label}>EXERCISES</Text>
            <Text style={s.count}>{exercises.length}</Text>
          </View>
        )}

        <View style={s.list}>
          {exercises.map((exercise, index) => {
            const selected = selectedIndex === index;
            return (
              <TouchableOpacity
                key={`${exercise.phase ?? exercise.name}-${index}`}
                style={[s.row, selected && s.rowSelected]}
                onPress={() =>
                  setSelectedIndex((current) =>
                    current === index ? null : index,
                  )
                }
                activeOpacity={0.9}
                testID={`edit-template-exercise-${index}`}
              >
                <View style={s.reorderCol}>
                  {selected ? (
                    <>
                      <TouchableOpacity
                        onPress={() => moveExercise(index, -1)}
                        hitSlop={8}
                        testID={`edit-template-move-up-${index}`}
                      >
                        <Ionicons
                          name="chevron-up"
                          size={16}
                          color={colors.amber}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => moveExercise(index, 1)}
                        hitSlop={8}
                        testID={`edit-template-move-down-${index}`}
                      >
                        <Ionicons
                          name="chevron-down"
                          size={16}
                          color={colors.amber}
                        />
                      </TouchableOpacity>
                    </>
                  ) : (
                    <Ionicons
                      name="menu-outline"
                      size={18}
                      color={colors.muted}
                    />
                  )}
                </View>

                <View style={s.rowCopy}>
                  <Text style={s.exerciseName} numberOfLines={1}>
                    {exercise.phase ?? exercise.name}
                  </Text>
                  {exercise.note ? (
                    <Text style={s.rowNote} numberOfLines={1}>
                      {exercise.note}
                    </Text>
                  ) : null}
                </View>

                <TouchableOpacity
                  style={s.setsPill}
                  onPress={() =>
                    isCardio ? openCardioEditor(index) : openSetsEditor(index)
                  }
                  testID={`edit-template-sets-${index}`}
                >
                  <Text style={s.setsText}>
                    {formatSessionTemplateSetReps(exercise)}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => removeExercise(index)}
                  hitSlop={8}
                  testID={`edit-template-remove-${index}`}
                >
                  <Ionicons
                    name="close"
                    size={18}
                    color={colors.destructive}
                  />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={s.addBtn}
          onPress={() => (isCardio ? addCardioBlock() : setShowPicker(true))}
          testID="edit-template-add"
        >
          <Text style={s.addBtnText}>
            {isCardio ? "+ Add Block" : "+ Add Exercise"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={s.footer}>
        <TouchableOpacity
          style={s.cancelBtn}
          onPress={discardAndLeave}
          testID="edit-template-cancel"
        >
          <Text style={s.cancelText}>Cancel</Text>
        </TouchableOpacity>
        <PrimaryButton
          label="Save"
          onPress={() => void handleSave()}
          testID="edit-template-save"
          fullWidth={false}
          style={{ flex: 1 }}
        />
      </View>

      {isCardio ? null : (
        <TemplateExercisePicker
          visible={showPicker}
          onClose={() => setShowPicker(false)}
          onAddSelected={addExercises}
          addedExercises={exercises.map((exercise) => exercise.name)}
          exercisePool={
            libraryExercises.length > 0
              ? libraryItemNames(libraryExercises)
              : undefined
          }
        />
      )}

      <Modal
        visible={setsEditIndex != null}
        transparent
        animationType="fade"
        onRequestClose={() => setSetsEditIndex(null)}
      >
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>Sets & reps</Text>
            <View style={s.modalRow}>
              <View style={s.modalField}>
                <Text style={s.modalLabel}>SETS</Text>
                <TextInput
                  style={s.modalInput}
                  value={setsDraft}
                  onChangeText={setSetsDraft}
                  keyboardType="number-pad"
                  testID="edit-template-sets-input"
                />
              </View>
              <View style={s.modalField}>
                <Text style={s.modalLabel}>REPS</Text>
                <TextInput
                  style={s.modalInput}
                  value={repsDraft}
                  onChangeText={setRepsDraft}
                  keyboardType="number-pad"
                  testID="edit-template-reps-input"
                />
              </View>
            </View>
            <View style={s.modalActions}>
              <TouchableOpacity
                style={s.cancelBtn}
                onPress={() => setSetsEditIndex(null)}
              >
                <Text style={s.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <PrimaryButton
                label="Done"
                onPress={applySetsEditor}
                testID="edit-template-sets-apply"
                fullWidth={false}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={cardioEditIndex != null}
        transparent
        animationType="fade"
        onRequestClose={() => setCardioEditIndex(null)}
      >
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>Edit block</Text>

            <Text style={s.modalLabel}>PHASE</Text>
            <View style={s.chipWrap}>
              {CARDIO_PHASES.map((phase) => {
                const active = cardioDraft.phase === phase;
                return (
                  <TouchableOpacity
                    key={phase}
                    style={[s.choiceChip, active && s.choiceChipActive]}
                    onPress={() =>
                      setCardioDraft((current) => ({ ...current, phase }))
                    }
                    testID={`edit-cardio-phase-${phase}`}
                  >
                    <Text
                      style={[
                        s.choiceChipText,
                        active && s.choiceChipTextActive,
                      ]}
                    >
                      {phase}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={s.modalRow}>
              <StepperField
                label="MIN"
                value={cardioDraft.minutes}
                onChange={(minutes) =>
                  setCardioDraft((current) => ({ ...current, minutes }))
                }
                min={0}
                max={45}
                testID="edit-cardio-minutes"
                colors={colors}
                styles={s}
              />
              <StepperField
                label="SEC"
                value={cardioDraft.seconds}
                onChange={(seconds) =>
                  setCardioDraft((current) => ({ ...current, seconds }))
                }
                min={0}
                max={59}
                step={5}
                testID="edit-cardio-seconds"
                colors={colors}
                styles={s}
              />
              <StepperField
                label={(cardioDraft.effortLabel || "LEVEL").toUpperCase()}
                value={cardioDraft.level}
                onChange={(level) =>
                  setCardioDraft((current) => ({ ...current, level }))
                }
                min={0.5}
                max={20}
                step={0.5}
                decimal
                testID="edit-cardio-level"
                colors={colors}
                styles={s}
              />
            </View>

            <Text style={s.modalLabel}>EFFORT</Text>
            <View style={s.chipWrap}>
              {CARDIO_EFFORT_LABELS.map((effortLabel) => {
                const active = cardioDraft.effortLabel === effortLabel;
                return (
                  <TouchableOpacity
                    key={effortLabel}
                    style={[s.choiceChip, active && s.choiceChipActive]}
                    onPress={() =>
                      setCardioDraft((current) => ({
                        ...current,
                        effortLabel,
                      }))
                    }
                    testID={`edit-cardio-effort-${effortLabel}`}
                  >
                    <Text
                      style={[
                        s.choiceChipText,
                        active && s.choiceChipTextActive,
                      ]}
                    >
                      {effortLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={s.modalLabel}>NOTE</Text>
            <TextInput
              style={s.noteInput}
              value={cardioDraft.note}
              onChangeText={(note) =>
                setCardioDraft((current) => ({ ...current, note }))
              }
              placeholder="e.g. 15s pick-up / 45s easy × 6"
              placeholderTextColor={colors.muted}
              testID="edit-cardio-note"
            />

            <View style={s.modalActions}>
              <TouchableOpacity
                style={s.cancelBtn}
                onPress={() => setCardioEditIndex(null)}
              >
                <Text style={s.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <PrimaryButton
                label="Done"
                onPress={applyCardioEditor}
                testID="edit-cardio-apply"
                fullWidth={false}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function clampNumber(value: string, min: number, max: number): number {
  return clampDecimal(value, min, max, 1);
}

function clampDecimal(
  value: string,
  min: number,
  max: number,
  step: number,
): number {
  const parsed = Number.parseFloat(value);
  const n = Number.isNaN(parsed) ? min : parsed;
  const rounded = Math.round(n / step) * step;
  return Math.min(max, Math.max(min, Number(rounded.toFixed(2))));
}

function formatStepperValue(value: number, step: number): string {
  if (step < 1) {
    const rounded = Math.round(value * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  }
  return String(Math.round(value));
}

function StepperField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  decimal = false,
  testID,
  colors,
  styles: s,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  min: number;
  max: number;
  step?: number;
  decimal?: boolean;
  testID: string;
  colors: ColorScheme;
  styles: ReturnType<typeof createStyles>;
}) {
  const bump = (direction: -1 | 1) => {
    onChange(formatStepperValue(clampDecimal(value, min, max, step) + direction * step, step));
  };

  return (
    <View style={s.modalField}>
      <Text style={s.modalLabel}>{label}</Text>
      <View style={s.stepper}>
        <TouchableOpacity
          style={s.stepperBtn}
          onPress={() => bump(-1)}
          testID={`${testID}-minus`}
        >
          <Ionicons name="remove" size={16} color={colors.text} />
        </TouchableOpacity>
        <TextInput
          style={s.stepperInput}
          value={value}
          onChangeText={onChange}
          keyboardType={decimal ? "decimal-pad" : "number-pad"}
          testID={`${testID}-input`}
        />
        <TouchableOpacity
          style={s.stepperBtn}
          onPress={() => bump(1)}
          testID={`${testID}-plus`}
        >
          <Ionicons name="add" size={16} color={colors.text} />
        </TouchableOpacity>
      </View>
    </View>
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
      paddingBottom: 12,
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
      fontSize: 16,
      color: colors.text,
      textAlign: "center",
    },
    unsavedWrap: {
      minWidth: 72,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "flex-end",
      gap: 6,
    },
    unsavedPlaceholder: {
      width: 72,
    },
    unsavedDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: colors.amber,
    },
    unsavedText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 12,
      color: colors.amber,
    },
    scroll: {
      paddingHorizontal: spacing.screenPadding,
      paddingBottom: 24,
    },
    label: {
      fontFamily: fonts.bodyMedium,
      fontSize: 10,
      letterSpacing: 2,
      color: colors.subtext,
      marginBottom: 8,
    },
    nameInput: {
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.amber,
      borderRadius: radius.lg,
      paddingHorizontal: 14,
      paddingVertical: Platform.OS === "ios" ? 14 : 10,
      fontFamily: fonts.bodySemi,
      fontSize: 16,
      color: colors.text,
      marginBottom: 24,
    },
    exercisesHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    count: {
      fontFamily: fonts.mono,
      fontSize: 12,
      color: colors.subtext,
      marginBottom: 8,
    },
    list: {
      gap: 10,
      marginBottom: 12,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      paddingHorizontal: 12,
      paddingVertical: 12,
      borderWidth: 1,
      borderColor: "transparent",
    },
    rowSelected: {
      borderColor: colors.amber,
    },
    reorderCol: {
      width: 22,
      alignItems: "center",
      justifyContent: "center",
      gap: 0,
    },
    rowCopy: {
      flex: 1,
      gap: 2,
    },
    exerciseName: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.text,
    },
    rowNote: {
      fontFamily: fonts.body,
      fontSize: 11,
      color: colors.muted,
    },
    setsPill: {
      backgroundColor: colors.background,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderWidth: 1,
      borderColor: colors.border,
    },
    setsText: {
      fontFamily: fonts.mono,
      fontSize: 12,
      color: colors.subtext,
    },
    addBtn: {
      borderWidth: 1.5,
      borderStyle: "dashed",
      borderColor: colors.amber,
      borderRadius: radius.lg,
      paddingVertical: 14,
      alignItems: "center",
    },
    addBtnText: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.amber,
    },
    footer: {
      flexDirection: "row",
      gap: 10,
      paddingHorizontal: spacing.screenPadding,
      paddingTop: 12,
      paddingBottom: Platform.OS === "ios" ? 8 : 16,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    cancelBtn: {
      flex: 1,
      borderRadius: radius.lg,
      paddingVertical: 14,
      alignItems: "center",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cancelText: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: colors.text,
    },
    missing: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    missingTitle: {
      fontFamily: fonts.display,
      fontSize: 28,
      color: colors.border,
      letterSpacing: 2,
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: colors.bgOverlay,
      justifyContent: "center",
      padding: 24,
    },
    modalCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      padding: 18,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalTitle: {
      fontFamily: fonts.bodySemi,
      fontSize: 16,
      color: colors.text,
      marginBottom: 14,
    },
    modalRow: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 16,
    },
    modalField: {
      flex: 1,
    },
    modalLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 10,
      letterSpacing: 1.5,
      color: colors.subtext,
      marginBottom: 6,
    },
    modalInput: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: 12,
      paddingVertical: Platform.OS === "ios" ? 12 : 8,
      fontFamily: fonts.monoMedium,
      fontSize: 16,
      color: colors.text,
    },
    noteInput: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: 12,
      paddingVertical: Platform.OS === "ios" ? 12 : 8,
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.text,
      marginBottom: 16,
    },
    chipWrap: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 16,
    },
    choiceChip: {
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 6,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    choiceChipActive: {
      borderColor: colors.amber,
      backgroundColor: colors.amberDim,
    },
    choiceChipText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 12,
      color: colors.subtext,
    },
    choiceChipTextActive: {
      color: colors.amber,
    },
    stepper: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      overflow: "hidden",
    },
    stepperBtn: {
      width: 36,
      height: 40,
      alignItems: "center",
      justifyContent: "center",
    },
    stepperInput: {
      flex: 1,
      textAlign: "center",
      fontFamily: fonts.monoMedium,
      fontSize: 16,
      color: colors.text,
      paddingVertical: Platform.OS === "ios" ? 10 : 6,
    },
    modalActions: {
      flexDirection: "row",
      gap: 10,
    },
  });
}
