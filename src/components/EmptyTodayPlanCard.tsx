import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { fonts, ColorScheme, radius } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useMemo } from "react";

type Props = {
  onSetupWeek: () => void;
};

export default function EmptyTodayPlanCard({ onSetupWeek }: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.card} testID="empty-today-plan-card">
      <Text style={s.label}>TODAY'S PLAN</Text>

      <View style={s.body}>
        <View style={s.iconCircle}>
          <Ionicons name="calendar-outline" size={28} color={colors.amber} />
        </View>

        <Text style={s.title}>NO PLAN SET FOR TODAY</Text>

        <TouchableOpacity
          onPress={onSetupWeek}
          activeOpacity={0.75}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          testID="empty-setup-week"
        >
          <Text style={s.cta}>Set up your week →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    card: {
      borderRadius: radius.xl,
      borderWidth: 1.5,
      borderStyle: "dashed",
      borderColor: colors.amberDim,
      backgroundColor: colors.surface,
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 28,
      minHeight: 220,
      marginBottom: 12,
    },
    label: {
      fontFamily: fonts.body,
      fontSize: 10,
      letterSpacing: 2,
      color: colors.subtext,
      marginBottom: 20,
    },
    body: {
      alignItems: "center",
      justifyContent: "center",
      flexGrow: 1,
      gap: 16,
    },
    iconCircle: {
      width: 64,
      height: 64,
      borderRadius: 32,
      borderWidth: 1,
      borderColor: colors.amberDim,
      backgroundColor: colors.amberDim,
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 28,
      lineHeight: 32,
      letterSpacing: 1.5,
      color: colors.text,
      textAlign: "center",
    },
    cta: {
      fontFamily: fonts.bodyMedium,
      fontSize: 14,
      color: colors.amber,
      textDecorationLine: "underline",
      marginTop: 4,
    },
  });
}
