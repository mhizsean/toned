import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  ColorScheme,
  fonts,
  primaryButtonLabelDark,
  radius,
} from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import type { WeekSessionRow } from "../../utils/buddy";

type Props = {
  rows: WeekSessionRow[];
  updatedLabel: string;
  highlighted?: boolean;
};

export default function BuddyWeekSessionsCard({
  rows,
  updatedLabel,
  highlighted = false,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View
      style={[s.card, highlighted && s.cardHighlighted]}
      testID="buddy-week-sessions"
    >
      <Text style={s.title}>Leaderboard</Text>
      <Text style={s.subtitle}>This week's sessions</Text>
      <View style={s.list}>
        {rows.map((row) => (
          <View
            key={row.id}
            style={[s.row, row.gold && s.rowGold]}
            testID={`buddy-week-row-${row.id}`}
          >
            <View
              style={[s.medal, row.gold ? s.medalGold : s.medalSilver]}
            >
              <Text style={[s.medalLabel, row.gold && s.medalLabelGold]}>
                {row.place}
              </Text>
            </View>
            <Text style={s.name}>{row.label}</Text>
            <Text style={[s.count, row.gold && s.countGold]}>
              {row.count} {row.count === 1 ? "session" : "sessions"}
            </Text>
          </View>
        ))}
      </View>
      <Text style={s.updated}>{updatedLabel}</Text>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 18,
    },
    cardHighlighted: {
      borderColor: colors.amber,
    },
    title: {
      fontFamily: fonts.bodySemi,
      fontSize: 16,
      color: colors.text,
    },
    subtitle: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.subtext,
      marginTop: 4,
      marginBottom: 14,
    },
    list: {
      gap: 10,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 12,
    },
    rowGold: {
      borderColor: colors.amber,
      backgroundColor: colors.activeBanner,
    },
    medal: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
    },
    medalGold: {
      backgroundColor: colors.amber,
    },
    medalSilver: {
      backgroundColor: colors.elevated,
    },
    medalLabel: {
      fontFamily: fonts.bodySemi,
      fontSize: 13,
      color: colors.text,
    },
    medalLabelGold: {
      color: primaryButtonLabelDark,
    },
    name: {
      flex: 1,
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: colors.text,
    },
    count: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.subtext,
    },
    countGold: {
      color: colors.amber,
    },
    updated: {
      marginTop: 14,
      fontFamily: fonts.body,
      fontSize: 11,
      color: colors.muted,
      textAlign: "center",
    },
  });
}
