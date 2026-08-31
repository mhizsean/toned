import { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ColorScheme, fonts, radius } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import AuthPrimaryButton from "../auth/AuthPrimaryButton";

type Props = {
  onInvite: () => void;
  onSearch: () => void;
};

export default function BuddyEmptyState({ onInvite, onSearch }: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.wrap} testID="buddy-empty">
      <View style={s.iconWrap}>
        <Text style={s.emoji} accessibilityLabel="Handshake">
          🤝
        </Text>
      </View>
      <Text style={s.title}>Invite a friend to be your buddy</Text>
      <Text style={s.sub}>You can only have 1 buddy at a time</Text>
      <AuthPrimaryButton
        label="Invite"
        onPress={onInvite}
        testID="buddy-invite"
      />
      <TouchableOpacity
        onPress={onSearch}
        activeOpacity={0.7}
        testID="buddy-search-users"
        accessibilityRole="button"
        accessibilityLabel="Search for users"
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Text style={s.search}>Search for users</Text>
      </TouchableOpacity>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    wrap: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 28,
    },
    iconWrap: {
      width: 88,
      height: 88,
      borderRadius: radius.hero,
      backgroundColor: colors.amberDim,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 28,
      shadowColor: colors.amber,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.45,
      shadowRadius: 18,
    },
    emoji: {
      fontSize: 40,
      lineHeight: 48,
    },
    title: {
      fontFamily: fonts.bodySemi,
      fontSize: 26,
      lineHeight: 32,
      color: colors.text,
      textAlign: "center",
      marginBottom: 10,
    },
    sub: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.subtext,
      textAlign: "center",
      marginBottom: 28,
    },
    search: {
      marginTop: 18,
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.subtext,
    },
  });
}
