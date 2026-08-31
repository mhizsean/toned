import { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ColorScheme, fonts } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import BottomSheet from "../BottomSheet";

type Props = {
  visible: boolean;
  onClose: () => void;
  onRemove: () => void;
  onBlock: () => void;
};

export default function BuddyMoreSheet({
  visible,
  onClose,
  onRemove,
  onBlock,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <BottomSheet visible={visible} onClose={onClose} fitContent>
      <View testID="buddy-more-sheet">
        <Text style={s.title}>BUDDY OPTIONS</Text>
        <TouchableOpacity
          style={s.row}
          onPress={onRemove}
          testID="buddy-remove"
        >
          <Text style={s.rowLabel}>Remove buddy</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={s.row}
          onPress={onBlock}
          testID="buddy-block"
        >
          <Text style={[s.rowLabel, { color: colors.destructive }]}>
            Block buddy
          </Text>
        </TouchableOpacity>
      </View>
    </BottomSheet>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    title: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 1.4,
      color: colors.muted,
      marginBottom: 12,
    },
    row: {
      paddingVertical: 16,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    rowLabel: {
      fontFamily: fonts.bodySemi,
      fontSize: 16,
      color: colors.text,
    },
  });
}
