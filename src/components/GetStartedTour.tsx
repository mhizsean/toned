import { useMemo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  GET_STARTED_TOUR_STEPS,
  type GetStartedTourRoute,
} from "../content/getStartedTour";
import { ColorScheme, fonts } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import PrimaryButton from "./PrimaryButton";

type Props = {
  finishLabel?: string;
  onFinish: (route?: GetStartedTourRoute) => void;
};

export default function GetStartedTour({
  finishLabel = "GET STARTED",
  onFinish,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [index, setIndex] = useState(0);
  const step = GET_STARTED_TOUR_STEPS[index];
  const last = index === GET_STARTED_TOUR_STEPS.length - 1;

  if (!step) return null;

  return (
    <SafeAreaView style={s.safe} edges={["top", "bottom"]}>
      <View style={s.screen} testID="get-started-tour">
        <View style={s.top}>
          <Text style={s.kicker}>HOW TO GET STARTED</Text>
          <TouchableOpacity
            onPress={() => onFinish()}
            testID="get-started-tour-skip"
            accessibilityRole="button"
            accessibilityLabel="Skip tour"
          >
            <Text style={s.skip}>Skip</Text>
          </TouchableOpacity>
        </View>

        <View style={s.body}>
          <View style={s.iconWrap}>
            <Ionicons name={step.icon} size={32} color={colors.amber} />
          </View>
          <Text style={s.stepCount} testID="get-started-tour-count">
            {`${index + 1} of ${GET_STARTED_TOUR_STEPS.length}`}
          </Text>
          <Text style={s.title} testID="get-started-tour-title">
            {step.title}
          </Text>
          <Text style={s.copy}>{step.body}</Text>
        </View>

        <View style={s.footer}>
          <View style={s.dots}>
            {GET_STARTED_TOUR_STEPS.map((item, dotIndex) => (
              <View
                key={item.id}
                style={[s.dot, dotIndex === index && s.dotActive]}
              />
            ))}
          </View>

          {step.route && step.actionLabel ? (
            <TouchableOpacity
              style={s.secondary}
              onPress={() => onFinish(step.route)}
              testID="get-started-tour-open"
              accessibilityRole="button"
            >
              <Text style={s.secondaryLabel}>{step.actionLabel}</Text>
            </TouchableOpacity>
          ) : null}

          <PrimaryButton
            label={last ? finishLabel : "NEXT"}
            onPress={() => {
              if (last) {
                onFinish();
                return;
              }
              setIndex((current) => current + 1);
            }}
            testID={last ? "get-started-tour-finish" : "get-started-tour-next"}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
    screen: {
      flex: 1,
      paddingHorizontal: 24,
      paddingTop: 12,
      paddingBottom: 16,
    },
    top: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    kicker: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 1.6,
      color: colors.muted,
    },
    skip: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.amber,
    },
    body: {
      flex: 1,
      justifyContent: "center",
      paddingBottom: 24,
    },
    iconWrap: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: colors.amberDim,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 20,
    },
    stepCount: {
      fontFamily: fonts.body,
      fontSize: 12,
      letterSpacing: 1.2,
      color: colors.subtext,
      marginBottom: 10,
    },
    title: {
      fontFamily: fonts.bodySemi,
      fontSize: 28,
      lineHeight: 34,
      color: colors.text,
      marginBottom: 12,
    },
    copy: {
      fontFamily: fonts.body,
      fontSize: 16,
      lineHeight: 24,
      color: colors.subtext,
    },
    footer: {
      gap: 12,
    },
    dots: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 8,
      marginBottom: 8,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.border,
    },
    dotActive: {
      backgroundColor: colors.amber,
      width: 18,
    },
    secondary: {
      alignItems: "center",
      paddingVertical: 8,
    },
    secondaryLabel: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.amber,
    },
  });
}
