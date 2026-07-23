import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useMemo } from "react";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";

const PLACEHOLDERS = [
  {
    id: "pre-workout",
    title: "Pre-Workout",
    subtitle: "5-min mobility",
    emoji: "🧘",
    accent: "#1E3A5F",
  },
  {
    id: "cardio",
    title: "Cardio",
    subtitle: "20-min steady state",
    emoji: "🏃",
    accent: "#3D2A1F",
  },
  {
    id: "post-workout",
    title: "Post-Workout",
    subtitle: "Cool-down stretch",
    emoji: "💆",
    accent: "#2A1F3D",
  },
] as const;

export default function QuickStartSessions() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.wrap} testID="quick-start-sessions">
      <Text style={s.label}>QUICK START SESSIONS</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.row}
      >
        {PLACEHOLDERS.map((card) => (
          <View
            key={card.id}
            style={[s.card, { backgroundColor: card.accent }]}
            testID={`quick-start-${card.id}`}
          >
            <Text style={s.emoji}>{card.emoji}</Text>
            <Text style={s.title}>{card.title}</Text>
            <Text style={s.subtitle}>{card.subtitle}</Text>
          </View>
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
      borderColor: "rgba(255,255,255,0.08)",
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
      color: "rgba(248,248,245,0.65)",
    },
  });
}
