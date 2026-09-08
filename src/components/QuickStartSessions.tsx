import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { useMemo } from "react";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { router } from "expo-router";
import {
  formatSessionTemplateMeta,
  pickQuickStartTemplates,
  SessionTemplateCategory,
} from "../data/sessionTemplates";
import { useSessionTemplateStore } from "../store/sessionTemplateStore";

const CATEGORY_ACCENT: Record<SessionTemplateCategory, string> = {
  "pre-workout": "#2A221C",
  cardio: "#3A241C",
  "post-workout": "#241C18",
};

export default function QuickStartSessions() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const getTemplates = useSessionTemplateStore((state) => state.getTemplates);
  const catalogue = useSessionTemplateStore((state) => state.catalogue);
  const overrides = useSessionTemplateStore((state) => state.overrides);
  const cards = useMemo(
    () => pickQuickStartTemplates(getTemplates()),
    [getTemplates, catalogue, overrides],
  );

  if (cards.length === 0) return null;

  const openTemplate = (id: string) => {
    router.push({
      pathname: "/session-template",
      params: { id },
    });
  };

  return (
    <View style={s.wrap} testID="quick-start-sessions">
      <Text style={s.label}>QUICK START SESSIONS</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.row}
      >
        {cards.map((template) => (
          <TouchableOpacity
            key={template.id}
            style={[s.card, { backgroundColor: CATEGORY_ACCENT[template.category] }]}
            onPress={() => openTemplate(template.id)}
            activeOpacity={0.85}
            testID={`quick-start-${template.category}`}
          >
            <Text style={s.emoji}>{template.emoji}</Text>
            <Text style={s.title} numberOfLines={2}>
              {template.title}
            </Text>
            <Text style={s.subtitle} numberOfLines={1}>
              {formatSessionTemplateMeta(template)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    wrap: {
      marginBottom: spacing.sectionGap,
    },
    label: {
      fontFamily: fonts.bodyMedium,
      fontSize: 10,
      letterSpacing: 2,
      color: colors.subtext,
      marginBottom: 12,
    },
    row: {
      gap: 10,
      paddingRight: 8,
    },
    card: {
      width: 132,
      minHeight: 150,
      borderRadius: radius.lg,
      padding: 14,
      justifyContent: "flex-end",
      borderWidth: 1,
      borderColor: "rgba(193,101,63,0.28)",
    },
    emoji: {
      fontSize: 28,
      marginBottom: 18,
    },
    title: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: "#F8F8F5",
      marginBottom: 4,
    },
    subtitle: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: "rgba(245,217,168,0.55)",
    },
  });
}
