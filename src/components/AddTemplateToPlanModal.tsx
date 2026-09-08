import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useEffect, useMemo, useState } from "react";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { DAYS, getToday } from "../constants/planning";
import { useTheme } from "../context/ThemeContext";
import { isDayConfigured } from "../data/exerciseTypes";
import type { SessionTemplate } from "../data/sessionTemplates";
import type { AddToPlanMode, PlanWeekday } from "../api/types/templates";
import type { WeeklySchedule } from "../types";
import type { PlanDayType } from "../utils/addTemplateToPlan";
import PrimaryButton from "./PrimaryButton";

type Props = {
  visible: boolean;
  template: SessionTemplate;
  weeklySchedule: WeeklySchedule;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (input: {
    day: PlanWeekday;
    mode: AddToPlanMode;
    dayType: PlanDayType;
  }) => void;
};

const DAY_TYPES: { label: string; value: PlanDayType }[] = [
  { label: "Gym", value: "gym" },
  { label: "Home", value: "home" },
];

export default function AddTemplateToPlanModal({
  visible,
  template,
  weeklySchedule,
  busy = false,
  onCancel,
  onConfirm,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [day, setDay] = useState<PlanWeekday>(getToday());
  const [mode, setMode] = useState<AddToPlanMode>("merge");
  const [dayType, setDayType] = useState<PlanDayType>("gym");

  const existing = weeklySchedule[day];
  const hasPlan = isDayConfigured(existing);
  const needsDayType = !hasPlan || mode === "replace" || existing?.type === "rest";

  useEffect(() => {
    if (!visible) return;
    const today = getToday();
    setDay(today);
    setMode("merge");
    const current = weeklySchedule[today];
    setDayType(current?.type === "home" ? "home" : "gym");
  }, [visible, template.id]);

  useEffect(() => {
    if (existing?.type === "home" || existing?.type === "gym") {
      setDayType(existing.type);
    }
  }, [day]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      testID="add-template-to-plan-modal"
    >
      <Pressable
        style={s.overlay}
        onPress={onCancel}
        testID="add-template-to-plan-overlay"
      >
        <Pressable style={s.card} onPress={(e) => e.stopPropagation()}>
          <Text style={s.title}>Add to plan</Text>
          <Text style={s.subtitle}>
            Copy “{template.title}” onto a weekday. This updates your weekly
            Plan, not today’s workout.
          </Text>

          <Text style={s.label}>DAY</Text>
          <View style={s.dayRow}>
            {DAYS.map((item) => (
              <TouchableOpacity
                key={item}
                style={[s.dayChip, day === item && s.dayChipOn]}
                onPress={() => setDay(item)}
                testID={`add-to-plan-day-${item}`}
              >
                <Text style={[s.dayChipText, day === item && s.dayChipTextOn]}>
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {hasPlan ? (
            <>
              <Text style={s.label}>IF THIS DAY ALREADY HAS A PLAN</Text>
              <View style={s.toggleRow}>
                <TouchableOpacity
                  style={[s.toggle, mode === "merge" && s.toggleOn]}
                  onPress={() => setMode("merge")}
                  testID="add-to-plan-mode-merge"
                >
                  <Text style={[s.toggleText, mode === "merge" && s.toggleTextOn]}>
                    Merge
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.toggle, mode === "replace" && s.toggleOn]}
                  onPress={() => setMode("replace")}
                  testID="add-to-plan-mode-replace"
                >
                  <Text
                    style={[s.toggleText, mode === "replace" && s.toggleTextOn]}
                  >
                    Replace
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          ) : null}

          {needsDayType ? (
            <>
              <Text style={s.label}>DAY TYPE</Text>
              <View style={s.toggleRow}>
                {DAY_TYPES.map((item) => (
                  <TouchableOpacity
                    key={item.value}
                    style={[s.toggle, dayType === item.value && s.toggleOn]}
                    onPress={() => setDayType(item.value)}
                    testID={`add-to-plan-type-${item.value}`}
                  >
                    <Text
                      style={[
                        s.toggleText,
                        dayType === item.value && s.toggleTextOn,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : null}

          <View style={s.actions}>
            <TouchableOpacity
              style={s.cancelBtn}
              onPress={onCancel}
              disabled={busy}
              testID="add-to-plan-cancel"
            >
              <Text style={s.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <PrimaryButton
              label={busy ? "Adding…" : `Add to ${day}`}
              onPress={() =>
                onConfirm({
                  day,
                  mode: hasPlan ? mode : "replace",
                  dayType,
                })
              }
              disabled={busy}
              testID="add-to-plan-confirm"
              fullWidth={false}
              style={{ flex: 1.15 }}
            />
          </View>
          {busy ? (
            <ActivityIndicator
              color={colors.amber}
              style={s.spinner}
              testID="add-to-plan-busy"
            />
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: colors.bgOverlay,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: spacing.screenPadding,
    },
    card: {
      width: "100%",
      maxWidth: 360,
      backgroundColor: colors.surface,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 22,
      paddingTop: 24,
      paddingBottom: 18,
      ...Platform.select({
        ios: {
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 12 },
          shadowOpacity: 0.18,
          shadowRadius: 24,
        },
        android: { elevation: 8 },
        default: {},
      }),
    },
    title: {
      fontFamily: fonts.bodySemi,
      fontSize: 18,
      color: colors.text,
      textAlign: "center",
      marginBottom: 8,
    },
    subtitle: {
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.subtext,
      textAlign: "center",
      marginBottom: 18,
    },
    label: {
      fontFamily: fonts.bodyMedium,
      fontSize: 10,
      letterSpacing: 1,
      color: colors.muted,
      marginBottom: 8,
    },
    dayRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
      marginBottom: 16,
    },
    dayChip: {
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.border,
    },
    dayChipOn: {
      backgroundColor: colors.amberDim,
      borderColor: colors.amber,
    },
    dayChipText: {
      fontFamily: fonts.bodySemi,
      fontSize: 12,
      color: colors.subtext,
    },
    dayChipTextOn: {
      color: colors.amber,
    },
    toggleRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 16,
    },
    toggle: {
      flex: 1,
      borderRadius: radius.lg,
      paddingVertical: 12,
      alignItems: "center",
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.border,
    },
    toggleOn: {
      backgroundColor: colors.amberDim,
      borderColor: colors.amber,
    },
    toggleText: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.subtext,
    },
    toggleTextOn: {
      color: colors.amber,
    },
    actions: {
      flexDirection: "row",
      gap: 10,
      width: "100%",
      marginTop: 4,
    },
    cancelBtn: {
      flex: 1,
      borderRadius: radius.lg,
      paddingVertical: 14,
      alignItems: "center",
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cancelText: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: colors.text,
    },
    spinner: {
      marginTop: 12,
    },
  });
}
