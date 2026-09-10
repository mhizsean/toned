import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ColorScheme, fonts } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";

const BAR_HEIGHT = 72;

type Props = {
  values: number[];
  labels?: string[];
  testID?: string;
};

export default function SparkBars({ values, labels, testID }: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const max = Math.max(0, ...values);

  return (
    <View testID={testID}>
      <View style={s.row}>
        {values.map((value, index) => {
          const pct = max > 0 ? value / max : 0;
          const height = value > 0 ? Math.max(6, pct * BAR_HEIGHT) : 4;
          return (
            <View key={index} style={s.col}>
              <View
                style={[
                  s.bar,
                  { height },
                  value > 0 ? s.barFilled : s.barEmpty,
                ]}
              />
            </View>
          );
        })}
      </View>
      {labels && labels.length === values.length ? (
        <View style={s.labels}>
          {labels.map((label, index) => (
            <Text key={index} style={s.tick} numberOfLines={1}>
              {label}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "flex-end",
      height: BAR_HEIGHT,
      gap: 6,
    },
    col: {
      flex: 1,
      height: BAR_HEIGHT,
      justifyContent: "flex-end",
    },
    bar: {
      width: "100%",
      borderRadius: 4,
    },
    barFilled: {
      backgroundColor: colors.amber,
    },
    barEmpty: {
      backgroundColor: colors.elevated,
    },
    labels: {
      flexDirection: "row",
      gap: 6,
      marginTop: 8,
    },
    tick: {
      flex: 1,
      fontFamily: fonts.mono,
      fontSize: 8,
      color: colors.muted,
      textAlign: "center",
    },
  });
}
