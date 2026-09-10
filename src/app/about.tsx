import { useMemo } from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import SettingsStackHeader from "../components/SettingsStackHeader";
import { MZSN_SITE_URL } from "../constants/links";
import { ColorScheme, fonts } from "../constants/theme";
import { TONED_ABOUT } from "../content/howToUse";
import { useTheme } from "../context/ThemeContext";
import { useTabBarInset } from "../hooks/useTabBarInset";

export default function AboutScreen() {
  const { colors } = useTheme();
  const tabBarInset = useTabBarInset();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [introBefore, introAfter] = TONED_ABOUT[0].split("MZSN");

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <SettingsStackHeader title="ABOUT TONED" subtitle="WHAT THIS APP IS" />

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: tabBarInset }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.card}>
          <Text style={s.body}>
            {introBefore}
            <Text
              style={s.link}
              onPress={() => Linking.openURL(MZSN_SITE_URL)}
              accessibilityRole="link"
              accessibilityLabel="MZSN"
            >
              mzsn
            </Text>
            {introAfter}
          </Text>
          {TONED_ABOUT.slice(1).map((paragraph) => (
            <Text key={paragraph.slice(0, 24)} style={[s.body, s.bodySpaced]}>
              {paragraph}
            </Text>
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
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      overflow: "hidden",
      paddingVertical: 16,
    },
    body: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.text,
      lineHeight: 22,
      paddingHorizontal: 16,
    },
    bodySpaced: {
      marginTop: 14,
    },
    link: {
      color: colors.amber,
      fontFamily: fonts.bodyMedium,
    },
  });
}
