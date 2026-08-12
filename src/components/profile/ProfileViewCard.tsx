import { useMemo, type ReactNode } from "react";
import { View, Text, StyleSheet } from "react-native";
import { fonts, ColorScheme } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { ProfileViewRow } from "../../utils/profileDisplay";

type Props = {
  title: string;
  rows?: ProfileViewRow[];
  footer?: ReactNode;
  testID?: string;
};

export default function ProfileViewCard({
  title,
  rows = [],
  footer,
  testID,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  if (rows.length === 0 && !footer) {
    return null;
  }

  return (
    <View style={s.wrap} testID={testID}>
      <Text style={s.title}>{title}</Text>
      <View style={s.card}>
        {rows.map((row, index) => (
          <View key={row.label}>
            {index > 0 ? <View style={s.divider} /> : null}
            <View style={s.row}>
              <Text style={s.label}>{row.label}</Text>
              <Text style={s.value}>{row.value}</Text>
            </View>
          </View>
        ))}
        {footer ? (
          <>
            {rows.length > 0 ? <View style={s.divider} /> : null}
            {footer}
          </>
        ) : null}
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    wrap: {
      gap: 10,
    },
    title: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 1.4,
      color: colors.muted,
      paddingHorizontal: 4,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 16,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    label: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.subtext,
      flexShrink: 0,
    },
    value: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.text,
      textAlign: "right",
      flex: 1,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
      marginHorizontal: 16,
    },
  });
}
