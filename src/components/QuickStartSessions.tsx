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
  SessionTemplateCategory,
} from "../data/sessionTemplates";

const PLACEHOLDERS: {
  id: SessionTemplateCategory;
  title: string;
  subtitle: string;
  emoji: string;
  accent: string;
}[] = [
  {
    id: "pre-workout",
    title: "Pre-Workout",
    subtitle: "5-min mobility",
    emoji: "🧘",
    accent: "#2A221C",
  },
  {
    id: "cardio",
    title: "Cardio",
    subtitle: "20-min steady state",
    emoji: "🏃",
    accent: "#3A241C",
  },
  {
    id: "post-workout",
    title: "Post-Workout",
    subtitle: "Cool-down stretch",
    emoji: "💆",
    accent: "#241C18",
  },
];

export default function QuickStartSessions() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  const openSessions = (category: SessionTemplateCategory) => {
    router.push({
      pathname: "/sessions",
      params: { tab: category },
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
        {PLACEHOLDERS.map((card) => (
          <TouchableOpacity
            key={card.id}
            style={[s.card, { backgroundColor: card.accent }]}
            onPress={() => openSessions(card.id)}
            activeOpacity={0.85}
            testID={`quick-start-${card.id}`}
          >
            <Text style={s.emoji}>{card.emoji}</Text>
            <Text style={s.title}>{card.title}</Text>
            <Text style={s.subtitle}>{card.subtitle}</Text>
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
