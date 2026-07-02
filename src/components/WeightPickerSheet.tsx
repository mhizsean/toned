import { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import { fonts, ColorScheme } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import BottomSheet from "./BottomSheet";
import {
  PRESET_WEIGHTS,
  findPresetWeight,
  formatWeightLabel,
  formatWeightPreview,
} from "../utils/weightOptions";

const ITEM_HEIGHT = 44;
const WHEEL_PADDING = ITEM_HEIGHT * 2;

type Props = {
  visible: boolean;
  initialWeight?: number;
  onClose: () => void;
  onConfirm: (weightKg: number) => void;
};

type WheelColumnProps = {
  values: number[];
  selected: number;
  onSelect: (value: number) => void;
  resetKey: number;
};

function WeightWheelColumn({
  values,
  selected,
  onSelect,
  resetKey,
}: WheelColumnProps) {
  const { colors } = useTheme();
  const s = useMemo(() => createWheelStyles(colors), [colors]);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    const index = values.indexOf(selected);
    if (index < 0) return;
    scrollRef.current?.scrollTo({
      y: index * ITEM_HEIGHT,
      animated: false,
    });
  }, [resetKey, selected, values]);

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.y / ITEM_HEIGHT);
    const clamped = Math.min(Math.max(index, 0), values.length - 1);
    onSelect(values[clamped]);
  };

  return (
    <View style={s.wheelWrap}>
      <View style={s.selectionBand} pointerEvents="none" />
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        onMomentumScrollEnd={handleScrollEnd}
        contentContainerStyle={{ paddingVertical: WHEEL_PADDING }}
      >
        {values.map((value) => {
          const active = value === selected;
          return (
            <View key={value} style={s.item}>
              <Text style={[s.itemText, active && s.itemTextActive]}>
                {formatWeightLabel(value)}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

function resolveInitialPreset(initialWeight = 0): number {
  return findPresetWeight(initialWeight) ?? 0;
}

export default function WeightPickerSheet({
  visible,
  initialWeight = 0,
  onClose,
  onConfirm,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [resetKey, setResetKey] = useState(0);
  const [selectedWeight, setSelectedWeight] = useState(0);

  useEffect(() => {
    if (!visible) return;
    setSelectedWeight(resolveInitialPreset(initialWeight));
    setResetKey((key) => key + 1);
  }, [visible, initialWeight]);

  const handleConfirm = () => {
    onConfirm(selectedWeight);
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} fitContent maxHeight="52%">
      <Text style={s.title}>SELECT WEIGHT</Text>
      <Text style={s.preview}>{formatWeightPreview(selectedWeight)}</Text>

      <WeightWheelColumn
        values={PRESET_WEIGHTS}
        selected={selectedWeight}
        onSelect={setSelectedWeight}
        resetKey={resetKey}
      />

      <TouchableOpacity style={s.confirmBtn} onPress={handleConfirm}>
        <Text style={s.confirmBtnText}>CONFIRM</Text>
      </TouchableOpacity>
    </BottomSheet>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    title: {
      fontFamily: fonts.display,
      fontSize: 14,
      color: colors.muted,
      letterSpacing: 2,
      marginBottom: 8,
    },
    preview: {
      fontFamily: fonts.mono,
      fontSize: 40,
      color: colors.amber,
      textAlign: "center",
      marginBottom: 16,
    },
    confirmBtn: {
      backgroundColor: colors.amber,
      borderRadius: 8,
      padding: 14,
      alignItems: "center",
      marginTop: 20,
    },
    confirmBtnText: {
      fontFamily: fonts.display,
      fontSize: 18,
      color: colors.background,
      letterSpacing: 1,
    },
  });
}

function createWheelStyles(colors: ColorScheme) {
  return StyleSheet.create({
    wheelWrap: {
      height: ITEM_HEIGHT * 5,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      backgroundColor: colors.background,
    },
    selectionBand: {
      position: "absolute",
      top: WHEEL_PADDING,
      left: 0,
      right: 0,
      height: ITEM_HEIGHT,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: colors.amber + "55",
      zIndex: 1,
    },
    item: {
      height: ITEM_HEIGHT,
      alignItems: "center",
      justifyContent: "center",
    },
    itemText: {
      fontFamily: fonts.mono,
      fontSize: 22,
      color: colors.muted,
    },
    itemTextActive: {
      color: colors.text,
      fontSize: 24,
    },
  });
}
