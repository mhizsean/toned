import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { useEffect, useMemo, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { fonts, ColorScheme, radius, spacing } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useTabBarInset } from "../hooks/useTabBarInset";
import {
  SESSION_TEMPLATE_FILTERS,
  SessionTemplate,
  SessionTemplateFilter,
  SessionTemplateSort,
  filterSessionTemplates,
  formatSessionTemplateMeta,
  nextSessionTemplateSort,
  parseSessionTemplateFilter,
  sessionTemplateSortLabel,
  sortSessionTemplates,
} from "../data/sessionTemplates";
import { useSessionTemplateStore } from "../store/sessionTemplateStore";

const COPPER = "#C1653F";

export default function SessionsScreen() {
  const { colors } = useTheme();
  const tabBarInset = useTabBarInset();
  const s = useMemo(() => createStyles(colors), [colors]);
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const getTemplates = useSessionTemplateStore((state) => state.getTemplates);
  const overrides = useSessionTemplateStore((state) => state.overrides);
  const removedIds = useSessionTemplateStore((state) => state.removedIds);
  const [filter, setFilter] = useState<SessionTemplateFilter>(() =>
    parseSessionTemplateFilter(tab),
  );
  const [sort, setSort] = useState<SessionTemplateSort>("default");

  useEffect(() => {
    setFilter(parseSessionTemplateFilter(tab));
  }, [tab]);

  const templates = useMemo(
    () =>
      sortSessionTemplates(
        filterSessionTemplates(getTemplates(), filter),
        sort,
      ),
    [filter, sort, getTemplates, overrides, removedIds],
  );

  const sortActive = sort !== "default";

  const openTemplate = (id: string) => {
    router.push({
      pathname: "/session-template",
      params: { id },
    });
  };

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <Text style={s.title}>SESSIONS</Text>
        <TouchableOpacity
          style={[s.sortBtn, sortActive && s.sortBtnActive]}
          onPress={() => setSort((current) => nextSessionTemplateSort(current))}
          accessibilityLabel={`Sort sessions: ${sessionTemplateSortLabel(sort)}`}
          testID="sessions-sort"
        >
          <Ionicons
            name="swap-vertical"
            size={18}
            color={sortActive ? COPPER : colors.text}
          />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.filters}
        style={s.filtersScroll}
      >
        {SESSION_TEMPLATE_FILTERS.map((item) => {
          const active = filter === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[s.filterChip, active && s.filterChipActive]}
              onPress={() => setFilter(item.id)}
              activeOpacity={0.85}
              testID={`sessions-filter-${item.id}`}
            >
              <Text style={[s.filterText, active && s.filterTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView
        contentContainerStyle={[s.list, { paddingBottom: tabBarInset }]}
        testID="sessions-list"
      >
        {templates.map((template) => (
          <SessionRow
            key={template.id}
            template={template}
            styles={s}
            onPress={() => openTemplate(template.id)}
          />
        ))}
        {templates.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>NO SESSIONS</Text>
            <Text style={s.emptySub}>Nothing in this filter yet</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function SessionRow({
  template,
  styles: s,
  onPress,
}: {
  template: SessionTemplate;
  styles: ReturnType<typeof createStyles>;
  onPress: () => void;
}) {
  const isSaved = template.source === "saved";

  return (
    <TouchableOpacity
      style={s.card}
      activeOpacity={0.85}
      onPress={onPress}
      testID={`session-template-${template.id}`}
    >
      <View style={s.iconBox}>
        <Text style={s.emoji}>{template.emoji}</Text>
      </View>
      <View style={s.copy}>
        <Text style={s.cardTitle}>{template.title}</Text>
        <Text style={s.cardMeta}>{formatSessionTemplateMeta(template)}</Text>
      </View>
      <View style={[s.badge, isSaved && s.badgeSaved]}>
        <Text style={[s.badgeText, isSaved && s.badgeTextSaved]}>
          {isSaved ? "YOUR SAVED" : "SYSTEM"}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingHorizontal: spacing.screenPadding,
      paddingTop: 8,
      paddingBottom: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 36,
      color: colors.text,
      letterSpacing: 2,
      lineHeight: 38,
    },
    sortBtn: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    sortBtnActive: {
      borderColor: COPPER,
      backgroundColor: "rgba(193,101,63,0.12)",
    },
    filtersScroll: {
      flexGrow: 0,
      marginBottom: 12,
    },
    filters: {
      paddingHorizontal: spacing.screenPadding,
      gap: 8,
    },
    filterChip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    filterChipActive: {
      backgroundColor: COPPER,
      borderColor: COPPER,
    },
    filterText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 13,
      color: colors.text,
    },
    filterTextActive: {
      color: "#FFFFFF",
    },
    list: {
      paddingHorizontal: spacing.screenPadding,
      gap: 10,
    },
    card: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: 12,
      gap: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    iconBox: {
      width: 44,
      height: 44,
      borderRadius: radius.md,
      backgroundColor: colors.background,
      alignItems: "center",
      justifyContent: "center",
    },
    emoji: {
      fontSize: 22,
    },
    copy: {
      flex: 1,
    },
    cardTitle: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: colors.text,
    },
    cardMeta: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.subtext,
      marginTop: 3,
    },
    badge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: "rgba(255,255,255,0.06)",
    },
    badgeSaved: {
      backgroundColor: "rgba(193,101,63,0.16)",
    },
    badgeText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 9,
      letterSpacing: 0.8,
      color: colors.muted,
    },
    badgeTextSaved: {
      color: COPPER,
    },
    empty: {
      paddingVertical: 48,
      alignItems: "center",
    },
    emptyTitle: {
      fontFamily: fonts.display,
      fontSize: 28,
      color: colors.border,
      letterSpacing: 2,
    },
    emptySub: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
      marginTop: 8,
    },
  });
}
