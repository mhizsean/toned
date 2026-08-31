import { useMemo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ColorScheme, fonts } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import {
  BUDDY_REACTION_EMOJI,
} from "../../data/buddySnapshots";
import {
  BUDDY_REACTIONS,
  type BuddyReaction,
  type BuddyRecord,
} from "../../types/buddy";

type Props = {
  title: string;
  records: BuddyRecord[];
  onReact: (recordId: string, reaction: BuddyReaction) => void;
};

export default function BuddyRecordsList({ title, records, onReact }: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [openId, setOpenId] = useState<string | null>(null);

  if (records.length === 0) return null;

  return (
    <View style={s.section} testID={`buddy-records-${title}`}>
      <Text style={s.title}>{title}</Text>
      {records.map((record) => (
        <View key={record.id} style={s.card} testID={`buddy-record-${record.id}`}>
          <Text style={s.exercise}>{record.exercise}</Text>
          <Text style={s.meta}>
            {record.primary} · {record.ago}
          </Text>
          <View style={s.reactions}>
            {record.reactions.map((reaction) => (
              <TouchableOpacity
                key={reaction}
                style={s.chip}
                onPress={() => onReact(record.id, reaction)}
                accessibilityLabel={`Toggle ${reaction}`}
              >
                <Text style={s.emoji}>{BUDDY_REACTION_EMOJI[reaction]}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={s.add}
              onPress={() =>
                setOpenId((current) => (current === record.id ? null : record.id))
              }
              accessibilityLabel="Add reaction"
              testID={`buddy-record-add-${record.id}`}
            >
              <Text style={s.addLabel}>+</Text>
            </TouchableOpacity>
          </View>
          {openId === record.id ? (
            <View style={s.picker} testID={`buddy-reaction-picker-${record.id}`}>
              {BUDDY_REACTIONS.map((reaction) => (
                <TouchableOpacity
                  key={reaction}
                  style={s.pickerChip}
                  onPress={() => {
                    onReact(record.id, reaction);
                    setOpenId(null);
                  }}
                  testID={`buddy-react-${record.id}-${reaction}`}
                >
                  <Text style={s.emoji}>{BUDDY_REACTION_EMOJI[reaction]}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    section: {
      gap: 10,
    },
    title: {
      fontFamily: fonts.bodySemi,
      fontSize: 16,
      color: colors.text,
      marginBottom: 2,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
    },
    exercise: {
      fontFamily: fonts.bodySemi,
      fontSize: 17,
      color: colors.text,
    },
    meta: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.subtext,
      marginTop: 4,
    },
    reactions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 14,
    },
    chip: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.elevated,
      alignItems: "center",
      justifyContent: "center",
    },
    add: {
      width: 32,
      height: 32,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    addLabel: {
      fontFamily: fonts.bodySemi,
      fontSize: 16,
      color: colors.subtext,
    },
    emoji: {
      fontSize: 14,
    },
    picker: {
      flexDirection: "row",
      alignSelf: "flex-start",
      gap: 8,
      marginTop: 12,
      backgroundColor: colors.elevated,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    pickerChip: {
      width: 32,
      height: 32,
      alignItems: "center",
      justifyContent: "center",
    },
  });
}
