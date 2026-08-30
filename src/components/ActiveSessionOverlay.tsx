import { useEffect, useMemo, useRef, type ReactNode } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ColorScheme, fonts } from "../constants/theme";
import { TAB_BAR_HEIGHT } from "../constants/tabBar";
import { useTheme } from "../context/ThemeContext";
import { useRestTimer } from "../hooks/useRestTimer";
import { useSessionTimer } from "../hooks/useSessionTimer";
import { useWorkoutStore } from "../store/workoutStore";
import { Session } from "../types";
import { formatClock } from "../utils/formatDuration";
import { DEFAULT_REST_SECONDS } from "../utils/restTimer";
import ActiveSessionView from "./ActiveSessionView";

const DISMISS_DISTANCE = 96;
const DISMISS_VELOCITY = 1.15;

export default function ActiveSessionOverlay() {
  const activeSession = useWorkoutStore((state) => state.activeSession);
  const sessionSheetOpen = useWorkoutStore((state) => state.sessionSheetOpen);
  const openSessionSheet = useWorkoutStore((state) => state.openSessionSheet);
  const minimizeSessionSheet = useWorkoutStore(
    (state) => state.minimizeSessionSheet,
  );
  const restTimer = useRestTimer(DEFAULT_REST_SECONDS);

  useEffect(() => {
    if (!activeSession?.id) {
      restTimer.skip();
    }
  }, [activeSession?.id, restTimer.skip]);

  if (!activeSession) return null;

  return (
    <>
      {sessionSheetOpen ? (
        <Modal
          visible
          animationType="slide"
          presentationStyle="overFullScreen"
          onRequestClose={minimizeSessionSheet}
        >
          <SessionSheet onMinimize={minimizeSessionSheet}>
            <ActiveSessionView restTimer={restTimer} />
          </SessionSheet>
        </Modal>
      ) : (
        <LiveSessionChip
          session={activeSession}
          onPress={openSessionSheet}
        />
      )}
    </>
  );
}

function SessionSheet({
  children,
  onMinimize,
}: {
  children: ReactNode;
  onMinimize: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useMemo(() => createSheetStyles(colors), [colors]);
  const translateY = useRef(new Animated.Value(0)).current;
  const windowHeight = Dimensions.get("window").height;

  useEffect(() => {
    translateY.setValue(0);
  }, [translateY]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) =>
          gesture.dy > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderMove: (_event, gesture) => {
          if (gesture.dy > 0) {
            translateY.setValue(gesture.dy);
          }
        },
        onPanResponderRelease: (_event, gesture) => {
          const shouldMinimize =
            gesture.dy > DISMISS_DISTANCE || gesture.vy > DISMISS_VELOCITY;
          if (shouldMinimize) {
            Animated.timing(translateY, {
              toValue: windowHeight,
              duration: 180,
              useNativeDriver: true,
            }).start(() => {
              translateY.setValue(0);
              onMinimize();
            });
            return;
          }
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 0,
          }).start();
        },
      }),
    [onMinimize, translateY, windowHeight],
  );

  return (
    <Animated.View
      style={[s.sheet, { transform: [{ translateY }] }]}
      testID="active-session-sheet"
    >
      <View
        {...panResponder.panHandlers}
        style={[s.handleHit, { paddingTop: Math.max(insets.top, 10) }]}
        testID="session-sheet-handle"
      >
        <View style={s.handle} />
      </View>
      {children}
    </Animated.View>
  );
}

function LiveSessionChip({
  session,
  onPress,
}: {
  session: Session;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useMemo(() => createChipStyles(colors), [colors]);
  const elapsedSeconds = useSessionTimer(session);
  const bottom = Math.max(insets.bottom, 12) + TAB_BAR_HEIGHT + 16;

  return (
    <Pressable
      testID="live-session-chip"
      onPress={onPress}
      style={[s.chip, { bottom }]}
      accessibilityRole="button"
      accessibilityLabel="Open live session"
    >
      <View style={s.dot} />
      <Text style={s.label}>LIVE</Text>
      <Text style={s.clock}>{formatClock(elapsedSeconds)}</Text>
    </Pressable>
  );
}

function createSheetStyles(colors: ColorScheme) {
  return StyleSheet.create({
    sheet: {
      flex: 1,
      backgroundColor: colors.background,
    },
    handleHit: {
      alignItems: "center",
      paddingBottom: 6,
    },
    handle: {
      width: 42,
      height: 5,
      borderRadius: 999,
      backgroundColor: colors.border,
    },
  });
}

function createChipStyles(colors: ColorScheme) {
  return StyleSheet.create({
    chip: {
      position: "absolute",
      alignSelf: "center",
      zIndex: 40,
      elevation: 20,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 999,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.18,
      shadowRadius: 10,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.liveDot,
    },
    label: {
      fontFamily: fonts.bodySemi,
      fontSize: 11,
      letterSpacing: 1.2,
      color: colors.live,
    },
    clock: {
      fontFamily: fonts.monoMedium,
      fontSize: 12,
      color: colors.text,
    },
  });
}
