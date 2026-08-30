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
import { PRIVACY_INTRO, PRIVACY_SECTIONS } from "../content/privacy";

export default function PrivacyScreen() {
  const { colors } = useTheme();
  const tabBarInset = useTabBarInset();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <TouchableOpacity
          onPress={() => router.replace("/settings")}
          style={s.backBtn}
          accessibilityLabel="Go back"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <View style={s.headerText}>
          <Text style={s.title}>PRIVACY</Text>
          <Text style={s.sub}>HOW YOUR DATA IS HANDLED</Text>
        </View>
      </View>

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
