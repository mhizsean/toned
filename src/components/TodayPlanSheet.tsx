import { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fonts, ColorScheme } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { PlannedScheduleExercise } from "../types";
import BottomSheet from "./BottomSheet";

const SHEET_MAX_HEIGHT_RATIO = 0.85;
const BOTTOM_SHEET_CHROME = 60;

type Props = {
  visible: boolean;
  focus?: string;
  exercises: PlannedScheduleExercise[];
  onClose: () => void;
  onStartWithPlan: () => void;
  onStartBlank: () => void;
};

export default function TodayPlanSheet({
  visible,
  focus,
  exercises,
  onClose,
  onStartWithPlan,
  onStartBlank,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [headerHeight, setHeaderHeight] = useState(72);
  const [footerHeight, setFooterHeight] = useState(118);

  const sheetMaxHeight =
    Dimensions.get("window").height * SHEET_MAX_HEIGHT_RATIO;
  const scrollMaxHeight = Math.max(
    100,
    sheetMaxHeight -
      BOTTOM_SHEET_CHROME -
      insets.bottom -
      headerHeight -
      footerHeight,
  );

  return (
    <BottomSheet visible={visible} onClose={onClose} fitContent>
      <View
        onLayout={(event) =>
          setHeaderHeight(event.nativeEvent.layout.height)
        }
      >
        <View style={s.header}>
          <Text style={s.title}>TODAY'S PLAN</Text>
          <TouchableOpacity
            onPress={onClose}
            style={s.closeBtn}
            accessibilityLabel="Close"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={s.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>
        {focus ? <Text style={s.focus}>{focus}</Text> : null}
      </View>

      <ScrollView
        style={{ maxHeight: scrollMaxHeight }}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.exList}>
          {exercises.map((ex, i) => (
            <View key={ex.name} style={s.exRow}>
              <Text style={s.exNum}>{String(i + 1).padStart(2, "0")}</Text>
              <Text style={s.exName}>{ex.name}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View
        style={s.footer}
        onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
      >
        <TouchableOpacity style={s.primaryBtn} onPress={onStartWithPlan}>
          <Text style={s.primaryBtnText}>START WITH TODAY'S PLAN</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.secondaryBtn} onPress={onStartBlank}>
          <Text style={s.secondaryBtnText}>START BLANK SESSION</Text>
        </TouchableOpacity>
      </View>
    </BottomSheet>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 4,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 14,
      color: colors.muted,
      letterSpacing: 2,
    },
    closeBtn: {
      padding: 4,
    },
    closeBtnText: {
      color: colors.muted,
      fontSize: 18,
    },
    focus: {
      fontFamily: fonts.display,
      fontSize: 28,
      color: colors.text,
      letterSpacing: 1,
      marginBottom: 16,
    },
    scrollContent: {
      flexGrow: 0,
    },
    exList: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 14,
      gap: 10,
    },
    exRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    exNum: {
      fontFamily: fonts.mono,
      fontSize: 11,
      color: colors.muted,
      minWidth: 24,
    },
    exName: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.text,
      flex: 1,
    },
    footer: {
      paddingTop: 12,
      gap: 10,
    },
    primaryBtn: {
      backgroundColor: colors.amber,
      borderRadius: 8,
      padding: 16,
      alignItems: "center",
    },
    primaryBtnText: {
      fontFamily: fonts.display,
      fontSize: 18,
      color: colors.background,
      letterSpacing: 1,
    },
    secondaryBtn: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      padding: 14,
      alignItems: "center",
    },
    secondaryBtnText: {
      fontFamily: fonts.display,
      fontSize: 16,
      color: colors.muted,
      letterSpacing: 1,
    },
  });
}
