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
import { Ionicons } from "@expo/vector-icons";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useWorkoutStore } from "../store/workoutStore";
import TemplateExercisePicker from "../components/TemplateExercisePicker";
import { confirmDestructive } from "../utils/alerts";
import {
  SessionTemplateExercise,
  formatSessionTemplateSetReps,
} from "../data/sessionTemplates";
import { useSessionTemplateStore } from "../store/sessionTemplateStore";

export default function EditSessionTemplateScreen() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const { id } = useLocalSearchParams<{ id?: string }>();
  const libraryExercises = useWorkoutStore((state) => state.libraryExercises);
  const getTemplate = useSessionTemplateStore((state) => state.getTemplate);
  const saveTemplate = useSessionTemplateStore((state) => state.saveTemplate);
  const template = getTemplate(id);

  const [title, setTitle] = useState(template?.title ?? "");
  const [exercises, setExercises] = useState<SessionTemplateExercise[]>(
    () => template?.exercises.map((exercise) => ({ ...exercise })) ?? [],
  );
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [setsEditIndex, setSetsEditIndex] = useState<number | null>(null);
  const [setsDraft, setSetsDraft] = useState("3");
  const [repsDraft, setRepsDraft] = useState("10");

  useEffect(() => {
    if (!template) return;
    setTitle(template.title);
    setExercises(template.exercises.map((exercise) => ({ ...exercise })));
  }, [template?.id]);

  const baseline = useMemo(() => {
    if (!template) return null;
    return JSON.stringify({
      title: template.title,
      exercises: template.exercises,
    });
  }, [template]);

  const current = JSON.stringify({ title: title.trim(), exercises });
  const isDirty = baseline != null && current !== baseline;

  if (!template) {
    return (
      <SafeAreaView style={s.safe} edges={["top", "bottom"]}>
        <View style={s.topBar}>
          <TouchableOpacity
            style={s.iconBtn}
            onPress={() => router.back()}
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

  const discardAndLeave = () => {
    if (!isDirty) {
      router.back();
      return;
    }
    confirmDestructive({
      title: "Discard changes?",
      message: "You have unsaved edits to this template.",
      confirmLabel: "Discard",
      onConfirm: () => router.back(),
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

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert("Name required", "Give this template a name.");
      return;
    }
    if (exercises.length === 0) {
      Alert.alert("Add exercises", "A template needs at least one exercise.");
      return;
    }

    const updated = {
      ...template,
      title: title.trim(),
      exercises,
      durationMin: Math.max(
        template.durationMin,
        Math.round(exercises.length * 2),
      ),
    };
    await saveTemplate(updated);
    router.replace({
      pathname: "/session-template",
      params: { id: template.id },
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
        <Text style={s.topTitle}>Edit Template</Text>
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

        <View style={s.exercisesHeader}>
          <Text style={s.label}>EXERCISES</Text>
          <Text style={s.count}>{exercises.length}</Text>
        </View>

        <View style={s.list}>
          {exercises.map((exercise, index) => {
            const selected = selectedIndex === index;
            return (
              <TouchableOpacity
                key={`${exercise.name}-${index}`}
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

                <Text style={s.exerciseName} numberOfLines={1}>
                  {exercise.name}
                </Text>

                <TouchableOpacity
                  style={s.setsPill}
                  onPress={() => openSetsEditor(index)}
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
          onPress={() => setShowPicker(true)}
          testID="edit-template-add"
        >
          <Text style={s.addBtnText}>+ Add Exercise</Text>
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
        <TouchableOpacity
          style={s.saveBtn}
          onPress={() => void handleSave()}
          testID="edit-template-save"
        >
          <Text style={s.saveText}>Save</Text>
        </TouchableOpacity>
      </View>

      <TemplateExercisePicker
        visible={showPicker}
        onClose={() => setShowPicker(false)}
        onAddSelected={addExercises}
        addedExercises={exercises.map((exercise) => exercise.name)}
        exercisePool={
          libraryExercises.length > 0 ? libraryExercises : undefined
        }
      />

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
              <TouchableOpacity
                style={s.saveBtn}
                onPress={applySetsEditor}
                testID="edit-template-sets-apply"
              >
                <Text style={s.saveText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    exerciseName: {
      flex: 1,
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.text,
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
    saveBtn: {
      flex: 1,
      borderRadius: radius.lg,
      paddingVertical: 14,
      alignItems: "center",
      backgroundColor: colors.amber,
    },
    saveText: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: "#0A0A0A",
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
    modalActions: {
      flexDirection: "row",
      gap: 10,
    },
  });
}
