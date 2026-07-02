import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { useMemo } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { fonts, ColorScheme } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useTabBarInset } from "../hooks/useTabBarInset";
import { HOW_TO_USE_STEPS, TONED_ABOUT } from "../content/howToUse";

export default function HowToUseScreen() {
  const { colors } = useTheme();
  const tabBarInset = useTabBarInset();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={s.backBtn}
          accessibilityLabel="Go back"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <View style={s.headerText}>
          <Text style={s.title}>HOW TO USE</Text>
          <Text style={s.sub}>GET THE MOST FROM TONED</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: tabBarInset }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={s.sectionLabel}>ABOUT TONED</Text>
        <View style={s.card}>
          <Text style={s.body}>{TONED_ABOUT}</Text>
        </View>

        <Text style={s.sectionLabel}>GETTING STARTED</Text>
        <View style={s.card}>
          {HOW_TO_USE_STEPS.map((step, index) => (
            <View key={step.title}>
              {index > 0 ? <View style={s.divider} /> : null}
              <View style={s.step}>
                <Text style={s.stepNum}>
                  {String(index + 1).padStart(2, "0")}
                </Text>
                <View style={s.stepContent}>
                  <Text style={s.stepTitle}>{step.title}</Text>
                  <Text style={s.stepBody}>{step.body}</Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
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
      alignItems: "flex-start",
      paddingHorizontal: 12,
      paddingTop: 8,
      paddingBottom: 8,
      gap: 4,
    },
    backBtn: {
      padding: 8,
      marginTop: 2,
    },
    headerText: {
      flex: 1,
      paddingRight: 20,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 36,
      color: colors.text,
      letterSpacing: 2,
      lineHeight: 38,
    },
    sub: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.muted,
      letterSpacing: 2,
      marginTop: 4,
    },
    scroll: {
      padding: 20,
      paddingTop: 10,
    },
    sectionLabel: {
      fontFamily: fonts.body,
      fontSize: 10,
      color: colors.muted,
      letterSpacing: 2,
      marginBottom: 8,
      marginTop: 8,
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      overflow: "hidden",
    },
    body: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.text,
      lineHeight: 22,
      padding: 16,
    },
    step: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      padding: 16,
    },
    stepNum: {
      fontFamily: fonts.mono,
      fontSize: 11,
      color: colors.amber,
      minWidth: 24,
      marginTop: 2,
    },
    stepContent: {
      flex: 1,
    },
    stepTitle: {
      fontFamily: fonts.bodyMedium,
      fontSize: 14,
      color: colors.text,
      marginBottom: 4,
    },
    stepBody: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
      lineHeight: 20,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginHorizontal: 16,
    },
  });
}
