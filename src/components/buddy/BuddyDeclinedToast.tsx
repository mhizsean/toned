import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ColorScheme, fonts, radius } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";

type Props = {
  onSendAnother: () => void;
};

export default function BuddyDeclinedToast({ onSendAnother }: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.toast} testID="buddy-declined-toast">
      <View style={s.icon}>
        <Ionicons name="return-up-back-outline" size={18} color={colors.text} />
      </View>
      <View style={s.copy}>
        <Text style={s.title}>They declined your invite</Text>
        <Text style={s.sub}>
          Rejected state ·{" "}
          <Text
            style={s.link}
            onPress={onSendAnother}
            testID="buddy-send-another"
            accessibilityRole="button"
          >
            Send another
          </Text>
        </Text>
      </View>
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    toast: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    icon: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.elevated,
      alignItems: "center",
      justifyContent: "center",
    },
    copy: {
      flex: 1,
    },
    title: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.text,
    },
    sub: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.subtext,
      marginTop: 3,
    },
    link: {
      fontFamily: fonts.bodySemi,
      color: colors.amber,
    },
  });
}
