import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { useMemo } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import SettingsStackHeader from "../components/SettingsStackHeader";
import { fonts, ColorScheme } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useTabBarInset } from "../hooks/useTabBarInset";
import { HOW_TO_USE_SECTIONS } from "../content/howToUse";

export default function HowToUseScreen() {
  const { colors } = useTheme();
  const tabBarInset = useTabBarInset();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <SettingsStackHeader
        title="HOW TO USE"
        subtitle="GET THE MOST FROM TONED"
      />

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: tabBarInset }]}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={s.tourCard}
          onPress={() => router.push("/get-started")}
          testID="how-to-use-tour"
          accessibilityRole="button"
        >
          <Text style={s.tourTitle}>Take the tour</Text>
          <Text style={s.tourBody}>
            A short walkthrough of Home, Plan, Sessions, and Buddy.
          </Text>
        </TouchableOpacity>
        {HOW_TO_USE_SECTIONS.map((section, sectionIndex) => (
          <View key={section.label}>
            <Text
              style={[
                s.sectionLabel,
                sectionIndex === 0 && s.sectionLabelFirst,
              ]}
            >
              {section.label}
            </Text>
            <View style={s.card}>
              {section.steps.map((step, index) => (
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
          </View>
        ))}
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
      marginTop: 20,
    },
    sectionLabelFirst: {
      marginTop: 8,
    },
    tourCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 16,
      marginTop: 8,
    },
    tourTitle: {
      fontFamily: fonts.bodyMedium,
      fontSize: 14,
      color: colors.text,
      marginBottom: 4,
    },
    tourBody: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
      lineHeight: 20,
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      overflow: "hidden",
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
