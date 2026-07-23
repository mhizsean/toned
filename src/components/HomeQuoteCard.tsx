import { View, Text, StyleSheet } from "react-native";
import { useMemo } from "react";
import { fonts } from "../constants/theme";

type Props = {
  title: string;
  subtitle?: string | null;
};

export default function HomeQuoteCard({ title, subtitle }: Props) {
  const s = useMemo(() => createStyles(), []);

  return (
    <View style={s.card} testID="home-quote-card">
      <Text style={s.title}>{title}</Text>
      {subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

function createStyles() {
  return StyleSheet.create({
    card: {
      backgroundColor: "#1A1A1A",
      borderRadius: 18,
      paddingTop: 20,
      paddingHorizontal: 20,
      paddingBottom: 18,
      marginBottom: 16,
      borderBottomWidth: 3,
      borderBottomColor: "#C1653F",
      alignItems: "center",
    },
    title: {
      fontFamily: fonts.bodySemi,
      fontSize: 17,
      lineHeight: 24,
      color: "#FFFFFF",
      textAlign: "center",
    },
    subtitle: {
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: "rgba(255,255,255,0.45)",
      textAlign: "center",
      marginTop: 8,
    },
  });
}
