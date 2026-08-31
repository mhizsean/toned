import { useMemo } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ColorScheme, fonts } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import type { BuddyActivityItem, BuddyActivityKind } from "../../types/buddy";
import BottomSheet from "../BottomSheet";

type Props = {
  visible: boolean;
  items: BuddyActivityItem[];
  cheeredIds: string[];
  onClose: () => void;
  onCheer: (activityId: string) => void;
};

const SECTION_LABEL = {
  today: "TODAY",
  week: "THIS WEEK",
} as const;

function titleColor(kind: BuddyActivityKind, colors: ColorScheme) {
  if (kind === "completed" || kind === "both") return colors.success;
  if (kind === "nudge" || kind === "pr" || kind === "eod") return colors.amber;
  return colors.subtext;
}

export default function BuddyActivitySheet({
  visible,
  items,
  cheeredIds,
  onClose,
  onCheer,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const today = items.filter((item) => item.section === "today");
  const week = items.filter((item) => item.section === "week");

  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeight="85%">
      <View style={s.wrap} testID="buddy-activity-sheet">
        <View style={s.header}>
          <Text style={s.title}>Buddy Activity</Text>
          <TouchableOpacity
            style={s.close}
            onPress={onClose}
            accessibilityLabel="Close"
            testID="buddy-activity-close"
          >
            <Ionicons name="close" size={16} color={colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={s.list}>
          <Section
            label={SECTION_LABEL.today}
            items={today}
            cheeredIds={cheeredIds}
            onCheer={onCheer}
            s={s}
            colors={colors}
          />
          <Section
            label={SECTION_LABEL.week}
            items={week}
            cheeredIds={cheeredIds}
            onCheer={onCheer}
            s={s}
            colors={colors}
          />
          {items.length === 0 ? (
            <Text style={s.empty}>No activity yet this week</Text>
          ) : null}
        </ScrollView>
      </View>
    </BottomSheet>
  );
}

function Section({
  label,
  items,
  cheeredIds,
  onCheer,
  s,
  colors,
}: {
  label: string;
  items: BuddyActivityItem[];
  cheeredIds: string[];
  onCheer: (activityId: string) => void;
  s: ReturnType<typeof createStyles>;
  colors: ColorScheme;
}) {
  if (items.length === 0) return null;
  return (
    <View style={s.section}>
      <Text style={s.sectionLabel}>{label}</Text>
      {items.map((item) => (
        <View key={item.id} style={s.item} testID={`buddy-activity-${item.id}`}>
          <Text style={s.time}>{item.timeLabel}</Text>
          <View style={s.itemCopy}>
            <Text style={[s.itemTitle, { color: titleColor(item.kind, colors) }]}>
              {item.title}
            </Text>
            {item.detail ? <Text style={s.itemDetail}>{item.detail}</Text> : null}
            {item.canCheer ? (
              <TouchableOpacity
                style={[
                  s.cheer,
                  cheeredIds.includes(item.id) && s.cheerOn,
                ]}
                onPress={() => onCheer(item.id)}
                testID={`buddy-cheer-${item.id}`}
              >
                <Text style={s.cheerLabel}>👏</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    wrap: {
      flex: 1,
      minHeight: 0,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 18,
    },
    title: {
      fontFamily: fonts.bodySemi,
      fontSize: 20,
      color: colors.text,
    },
    close: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.elevated,
      alignItems: "center",
      justifyContent: "center",
    },
    list: {
      paddingBottom: 12,
      gap: 22,
    },
    section: {
      gap: 14,
    },
    sectionLabel: {
      fontFamily: fonts.bodySemi,
      fontSize: 11,
      letterSpacing: 1.4,
      color: colors.muted,
    },
    item: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 14,
    },
    time: {
      width: 64,
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.muted,
      paddingTop: 2,
    },
    itemCopy: {
      flex: 1,
    },
    itemTitle: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
    },
    itemDetail: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.subtext,
      marginTop: 3,
    },
    cheer: {
      alignSelf: "flex-start",
      marginTop: 8,
      backgroundColor: colors.elevated,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    cheerOn: {
      backgroundColor: colors.amberDim,
    },
    cheerLabel: {
      fontSize: 14,
    },
    empty: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.muted,
      textAlign: "center",
      paddingVertical: 24,
    },
  });
}
