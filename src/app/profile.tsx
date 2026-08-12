import { useMemo } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { fonts, ColorScheme } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";

/** Minimal stub until Profile Step 2 builds the full edit screen. */
export default function ProfileScreen() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <SafeAreaView style={s.safe} edges={["top", "bottom"]} testID="profile-screen">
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
        <View style={s.headerSpacer} />
      </View>
      <View style={s.body}>
        <Text style={s.placeholder}>Profile editor coming next.</Text>
      </View>
    </SafeAreaView>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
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
    headerSpacer: {
      minWidth: 72,
    },
    body: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 24,
    },
    placeholder: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.muted,
      textAlign: "center",
    },
  });
}
