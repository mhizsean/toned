import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import BottomSheet from "../BottomSheet";
import PrimaryButton from "../PrimaryButton";
import { ColorScheme, fonts, radius } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { WeightUnit } from "../../types/profile";
import { sanitizeMetricInput } from "../../utils/metrics";

type Props = {
  visible: boolean;
  unit: WeightUnit;
  initialWeight: string;
  onClose: () => void;
  onSave: (weight: number) => void;
};

export default function WeighInSheet({
  visible,
  unit,
  initialWeight,
  onClose,
  onSave,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [value, setValue] = useState(initialWeight);

  useEffect(() => {
    if (visible) setValue(initialWeight);
  }, [visible, initialWeight]);

  const parsed = Number(value);
  const canSave = Number.isFinite(parsed) && parsed > 0;

  return (
    <BottomSheet visible={visible} onClose={onClose} fitContent>
      <View style={s.wrap}>
        <Text style={s.title}>LOG WEIGHT</Text>
        <Text style={s.sub}>Saved as today’s weigh-in</Text>
        <View style={s.row}>
          <TextInput
            style={s.input}
            value={value}
            onChangeText={(next) => setValue(sanitizeMetricInput(next))}
            placeholder="—"
            placeholderTextColor={colors.muted}
            keyboardType="decimal-pad"
            selectionColor={colors.amber}
            testID="weigh-in-input"
            accessibilityLabel="Body weight"
            autoFocus
          />
          <Text style={s.unit}>{unit}</Text>
        </View>
        <PrimaryButton
          label="SAVE"
          onPress={() => {
            if (!canSave) return;
            onSave(parsed);
          }}
          disabled={!canSave}
          testID="weigh-in-save"
        />
      </View>
    </BottomSheet>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    wrap: {
      paddingBottom: 8,
      gap: 12,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 28,
      color: colors.text,
      letterSpacing: 2,
      lineHeight: 30,
    },
    sub: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.muted,
      letterSpacing: 1,
      marginTop: -4,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    input: {
      flex: 1,
      minHeight: 52,
      borderRadius: radius.md,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      paddingHorizontal: 14,
      fontFamily: fonts.body,
      fontSize: 18,
      color: colors.text,
    },
    unit: {
      fontFamily: fonts.mono,
      fontSize: 14,
      color: colors.subtext,
      letterSpacing: 1,
      minWidth: 32,
    },
  });
}
