import { useEffect, useMemo, useRef, type ReactNode } from "react";
import {
  Animated,
  BackHandler,
  Dimensions,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderHandlers,
  type PanResponderGestureState,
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

const DISMISS_DISTANCE = 80;
const DISMISS_VELOCITY = 0.9;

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

  return sessionSheetOpen ? (
    <SessionSheet onMinimize={minimizeSessionSheet}>
      {(dragHandlers) => (
        <ActiveSessionView
          restTimer={restTimer}
          sheetDragHandlers={dragHandlers}
        />
      )}
    </SessionSheet>
  ) : (
    <LiveSessionChip session={activeSession} onPress={openSessionSheet} />
  );
}

function shouldDrag(gesture: PanResponderGestureState) {
  return gesture.dy > 10 && Math.abs(gesture.dy) > Math.abs(gesture.dx);
}

function SessionSheet({
  children,
  onMinimize,
}: {
  children: (handlers: GestureResponderHandlers) => ReactNode;
  onMinimize: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useMemo(() => createSheetStyles(colors), [colors]);
  const translateY = useRef(
    new Animated.Value(Dimensions.get("window").height),
  ).current;
  const windowHeight = Dimensions.get("window").height;

  useEffect(() => {
    Animated.timing(translateY, {
      toValue: 0,
      duration: 280,
      useNativeDriver: true,
    }).start();
  }, [translateY]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onMinimize();
      return true;
    });
    return () => sub.remove();
  }, [onMinimize]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) => shouldDrag(gesture),
        onMoveShouldSetPanResponderCapture: (_event, gesture) =>
          shouldDrag(gesture),
        onPanResponderTerminationRequest: () => false,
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

  const dragHandlers = panResponder.panHandlers;

  return (
    <View style={s.overlay} testID="active-session-overlay">
      <Animated.View
        style={[s.sheet, { transform: [{ translateY }] }]}
        testID="active-session-sheet"
      >
        <View
          {...dragHandlers}
          style={[s.handleHit, { paddingTop: Math.max(insets.top, 12) }]}
          testID="session-sheet-handle"
          collapsable={false}
        >
          <View style={s.handle} />
        </View>
        {children(dragHandlers)}
      </Animated.View>
    </View>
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
  const paused =
    session.exercises.length > 0 && session.timerStatus === "paused";
  const bottom = Math.max(insets.bottom, 12) + TAB_BAR_HEIGHT + 16;

  return (
    <Pressable
      testID="live-session-chip"
      onPress={onPress}
      style={[s.chip, { bottom }]}
      accessibilityRole="button"
      accessibilityLabel={paused ? "Open paused session" : "Open live session"}
    >
      <View style={[s.dot, paused && s.dotPaused]} />
      <Text style={[s.label, paused && s.labelPaused]}>
        {paused ? "PAUSED" : "LIVE"}
      </Text>
      <Text style={s.clock}>{formatClock(elapsedSeconds)}</Text>
    </Pressable>
  );
}

function createSheetStyles(colors: ColorScheme) {
  return StyleSheet.create({
    overlay: {
      ...StyleSheet.absoluteFillObject,
      zIndex: 50,
      elevation: 50,
    },
    sheet: {
      flex: 1,
      backgroundColor: colors.background,
    },
    handleHit: {
      alignItems: "center",
      paddingBottom: 10,
    },
    handle: {
      width: 48,
      height: 5,
      borderRadius: 999,
      backgroundColor: colors.muted,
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
    label: {
      fontFamily: fonts.bodySemi,
      fontSize: 11,
      letterSpacing: 1.2,
      color: colors.live,
    },
    labelPaused: {
      color: colors.subtext,
    },
    clock: {
      fontFamily: fonts.monoMedium,
      fontSize: 12,
      color: colors.text,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.liveDot,
    },
    dotPaused: {
      backgroundColor: colors.muted,
    },
  });
}
