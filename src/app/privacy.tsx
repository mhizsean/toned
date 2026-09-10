import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useMemo } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import SettingsStackHeader from "../components/SettingsStackHeader";
import { fonts, ColorScheme } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useTabBarInset } from "../hooks/useTabBarInset";
import { PRIVACY_INTRO, PRIVACY_SECTIONS } from "../content/privacy";

export default function PrivacyScreen() {
  const { colors } = useTheme();
  const tabBarInset = useTabBarInset();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <SettingsStackHeader
        title="PRIVACY"
        subtitle="HOW YOUR DATA IS HANDLED"
      />

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: tabBarInset }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.card}>
          <Text style={s.intro}>{PRIVACY_INTRO}</Text>
        </View>

        <View style={[s.card, s.sectionsCard]}>
          {PRIVACY_SECTIONS.map((section, index) => (
            <View key={section.title}>
              {index > 0 ? <View style={s.divider} /> : null}
              <View style={s.section}>
                <Text style={s.sectionTitle}>{section.title}</Text>
                <Text style={s.sectionBody}>{section.body}</Text>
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
    scroll: {
      padding: 20,
      paddingTop: 10,
      gap: 16,
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      overflow: "hidden",
    },
    sectionsCard: {
      marginTop: 0,
    },
    intro: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.text,
      lineHeight: 22,
      padding: 16,
    },
    section: {
      padding: 16,
    },
    sectionTitle: {
      fontFamily: fonts.bodyMedium,
      fontSize: 14,
      color: colors.text,
      marginBottom: 6,
    },
    sectionBody: {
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
