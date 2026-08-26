import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useMemo } from "react";
import { Ionicons } from "@expo/vector-icons";
import { ColorScheme, fonts, radius } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import type { ExerciseCategory } from "../data/exerciseTypes";
import {
  SessionTemplate,
  formatSessionTemplateMeta,
} from "../data/sessionTemplates";
import { useSessionTemplateStore } from "../store/sessionTemplateStore";
import { pastelForId } from "../utils/pastelColors";
import { groupTemplatesForDaySetup } from "../utils/daySetupTemplates";
import BottomSheet from "./BottomSheet";

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelectTemplate: (template: SessionTemplate) => void;
  dayFocuses: ExerciseCategory[];
};

export default function DaySetupTemplateSheet({
  visible,
  onClose,
  onSelectTemplate,
  dayFocuses,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const getTemplates = useSessionTemplateStore((state) => state.getTemplates);
  const overrides = useSessionTemplateStore((state) => state.overrides);
  const removedIds = useSessionTemplateStore((state) => state.removedIds);

  const { matching, other } = useMemo(
    () => groupTemplatesForDaySetup(getTemplates(), dayFocuses),
    [dayFocuses, getTemplates, overrides, removedIds],
  );

  const handleSelect = (template: SessionTemplate) => {
    onSelectTemplate(template);
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeight="80%">
      <View style={s.container} testID="day-setup-template-sheet">
        <View style={s.header}>
          <View style={s.headerCopy}>
            <Text style={s.title}>FROM TEMPLATE</Text>
            <Text style={s.subtitle}>
              Adds the exercises to this day. Sets and reps stay on the
              template.
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel="Close"
            testID="day-setup-template-close"
          >
            <Text style={s.done}>DONE</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={s.list}
          contentContainerStyle={s.listContent}
          testID="day-setup-template-list"
        >
          {matching.length > 0 ? (
            <Section
              label="Matches your focus"
              templates={matching}
              styles={s}
              onSelect={handleSelect}
            />
          ) : null}
          {other.length > 0 ? (
            <Section
              label={matching.length > 0 ? "Other templates" : "Templates"}
              templates={other}
              styles={s}
              onSelect={handleSelect}
            />
          ) : null}
          {matching.length === 0 && other.length === 0 ? (
            <View style={s.empty} testID="day-setup-template-empty">
              <Text style={s.emptyTitle}>NO TEMPLATES</Text>
              <Text style={s.emptySub}>
                Save a session template, then add it here.
              </Text>
            </View>
          ) : null}
        </ScrollView>
      </View>
    </BottomSheet>
  );
}

function Section({
  label,
  templates,
  styles: s,
  onSelect,
}: {
  label: string;
  templates: SessionTemplate[];
  styles: ReturnType<typeof createStyles>;
  onSelect: (template: SessionTemplate) => void;
}) {
  return (
    <View>
      <Text style={s.sectionLabel}>{label.toUpperCase()}</Text>
      {templates.map((template) => (
        <TouchableOpacity
          key={template.id}
          style={s.row}
          onPress={() => onSelect(template)}
          activeOpacity={0.8}
          testID={`day-setup-template-${template.id}`}
        >
          <View
            style={[s.iconBox, { backgroundColor: pastelForId(template.id) }]}
          >
            <Text style={s.emoji}>{template.emoji}</Text>
          </View>
          <View style={s.copy}>
            <Text style={s.name} numberOfLines={2}>
              {template.title}
            </Text>
            <Text style={s.meta}>{formatSessionTemplateMeta(template)}</Text>
          </View>
          <Ionicons name="add" size={20} color={s.plus.color} />
        </TouchableOpacity>
      ))}
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    container: {
      flex: 1,
      minHeight: 0,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 16,
      gap: 16,
    },
    headerCopy: {
      flex: 1,
      minWidth: 0,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 22,
      color: colors.text,
      letterSpacing: 1.5,
      lineHeight: 24,
    },
    subtitle: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.subtext,
      marginTop: 6,
      lineHeight: 18,
    },
    done: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      letterSpacing: 1,
      color: colors.amber,
      marginTop: 4,
    },
    list: {
      flex: 1,
    },
    listContent: {
      paddingBottom: 12,
    },
    sectionLabel: {
      fontFamily: fonts.body,
      fontSize: 10,
      color: colors.muted,
      letterSpacing: 2,
      marginBottom: 8,
      marginTop: 8,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
      gap: 10,
    },
    iconBox: {
      width: 44,
      height: 44,
      borderRadius: radius.md,
      alignItems: "center",
      justifyContent: "center",
    },
    emoji: {
      fontSize: 22,
    },
    copy: {
      flex: 1,
      minWidth: 0,
      gap: 3,
    },
    name: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: colors.text,
    },
    meta: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.subtext,
    },
    plus: {
      color: colors.amber,
    },
    empty: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 40,
      paddingHorizontal: 20,
    },
    emptyTitle: {
      fontFamily: fonts.display,
      fontSize: 24,
      color: colors.border,
      letterSpacing: 2,
      marginBottom: 8,
    },
    emptySub: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
      textAlign: "center",
      lineHeight: 20,
    },
  });
}
