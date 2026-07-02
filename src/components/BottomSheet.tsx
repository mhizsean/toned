import {
  Dimensions,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";
import { ReactNode, useEffect, useMemo, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ColorScheme } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";

type Props = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  maxHeight?: ViewStyle["maxHeight"];
  sheetStyle?: ViewStyle;
  fitContent?: boolean;
};

function resolveLength(
  value: ViewStyle["maxHeight"],
  windowHeight: number,
): number | undefined {
  if (value == null) return undefined;
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.endsWith("%")) {
    const pct = parseFloat(value);
    if (Number.isFinite(pct)) return (windowHeight * pct) / 100;
  }
  return undefined;
}

export default function BottomSheet({
  visible,
  onClose,
  children,
  maxHeight = "85%",
  sheetStyle,
  fitContent = false,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const windowHeight = Dimensions.get("window").height;

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }

    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  const keyboardOpen = keyboardHeight > 0;
  const expandedHeight = !fitContent
    ? resolveLength(maxHeight, windowHeight)
    : undefined;
  const availableAboveKeyboard = Math.max(0, windowHeight - keyboardHeight);

  const sheetSizing: ViewStyle = keyboardOpen
    ? {
        marginBottom: keyboardHeight,
        paddingBottom: 12,
        maxHeight: availableAboveKeyboard,
        ...(expandedHeight != null
          ? { height: Math.min(expandedHeight, availableAboveKeyboard) }
          : {}),
      }
    : {
        paddingBottom: 20 + insets.bottom,
        maxHeight,
        ...(expandedHeight != null ? { height: maxHeight } : {}),
      };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={s.keyboardAvoid}>
        <View style={s.overlay}>
          <Pressable style={s.backdrop} onPress={onClose} />
          <View style={[s.sheet, sheetSizing, sheetStyle]}>
            <View style={s.handle} />
            <View style={[s.content, fitContent && s.contentFit]}>{children}</View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    keyboardAvoid: {
      flex: 1,
    },
    overlay: {
      flex: 1,
      backgroundColor: colors.bgOverlay,
      justifyContent: "flex-end",
    },
    backdrop: {
      flex: 1,
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      paddingHorizontal: 20,
      paddingTop: 20,
    },
    content: {
      flex: 1,
      minHeight: 0,
    },
    contentFit: {
      flex: 0,
      minHeight: undefined,
    },
    handle: {
      width: 40,
      height: 4,
      backgroundColor: colors.border,
      borderRadius: 2,
      alignSelf: "center",
      marginBottom: 16,
    },
  });
}
