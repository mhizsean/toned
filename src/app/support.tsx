import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { submitSupport } from "../api/support";
import { getErrorMessage } from "../api/errors";
import BottomSheet from "../components/BottomSheet";
import PrimaryButton from "../components/PrimaryButton";
import { ColorScheme, fonts, radius } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import {
  SUPPORT_CATEGORIES,
  SUPPORT_MESSAGE_MAX,
  SUPPORT_MESSAGE_MIN,
  canSubmitSupport,
  supportCategoryLabel,
  type SupportCategoryId,
} from "../data/support";
import { useProfileStore } from "../store/profileStore";
import { normalizeUsername } from "../utils/username";

export default function SupportScreen() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const profileUsername = useProfileStore(
    (state) => state.profile?.username ?? "",
  );
  const lockedUsername = normalizeUsername(profileUsername);
  const [username, setUsername] = useState(lockedUsername);
  const [category, setCategory] = useState<SupportCategoryId | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const categoryLabel = supportCategoryLabel(category);
  const canSend = canSubmitSupport(username, category, message) && !sending;

  const resetForm = useCallback(() => {
    setCategory(null);
    setCategoryOpen(false);
    setMessage("");
    if (!lockedUsername) setUsername("");
  }, [lockedUsername]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        resetForm();
      };
    }, [resetForm]),
  );

  const handleSubmit = () => {
    if (
      !category ||
      !canSubmitSupport(username, category, message) ||
      sending
    ) {
      return;
    }
    setSending(true);
    void (async () => {
      try {
        await submitSupport({
          username: username.trim(),
          category,
          message: message.trim(),
        });
        resetForm();
        Alert.alert("Sent", "Thanks — we got your message.", [
          { text: "OK", onPress: () => router.replace("/settings") },
        ]);
      } catch (err) {
        Alert.alert(
          "Couldn’t send",
          getErrorMessage(err, "Please try again in a moment."),
        );
      } finally {
        setSending(false);
      }
    })();
  };

  useEffect(() => {
    if (lockedUsername) setUsername(lockedUsername);
  }, [lockedUsername]);

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <TouchableOpacity
          onPress={() => router.replace("/settings")}
          style={s.backBtn}
          accessibilityLabel="Go back"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <View style={s.headerText}>
          <Text style={s.title}>SUPPORT</Text>
          <Text style={s.sub}>QUESTIONS, BUGS, FEEDBACK</Text>
        </View>
      </View>

      <ScrollView
        style={s.body}
        contentContainerStyle={s.bodyContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={s.label}>USERNAME</Text>
        <TextInput
          style={[s.input, lockedUsername ? s.inputLocked : null]}
          value={username}
          onChangeText={setUsername}
          placeholder="Your username"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!lockedUsername}
          maxLength={20}
          testID="support-username"
        />

        <Text style={[s.label, s.labelSpaced]}>SUBJECT CATEGORY</Text>
        <TouchableOpacity
          style={s.select}
          onPress={() => setCategoryOpen(true)}
          activeOpacity={0.7}
          testID="support-category"
        >
          <Text style={[s.selectValue, !categoryLabel && s.selectPlaceholder]}>
            {categoryLabel ?? "Select a category"}
          </Text>
          <Ionicons name="chevron-down" size={18} color={colors.muted} />
        </TouchableOpacity>

        <Text style={[s.label, s.labelSpaced]}>MESSAGE</Text>
        <TextInput
          style={[s.input, s.message]}
          value={message}
          onChangeText={setMessage}
          placeholder="Describe the issue or share feedback"
          placeholderTextColor={colors.muted}
          multiline
          textAlignVertical="top"
          maxLength={SUPPORT_MESSAGE_MAX}
          testID="support-message"
        />
        <Text style={s.minCount} testID="support-message-count">
          min {SUPPORT_MESSAGE_MIN} char
        </Text>

        <View style={s.submit}>
          <PrimaryButton
            label={sending ? "Sending…" : "Send"}
            onPress={handleSubmit}
            disabled={!canSend}
            testID="support-submit"
          />
        </View>
      </ScrollView>

      <BottomSheet
        visible={categoryOpen}
        onClose={() => setCategoryOpen(false)}
        fitContent
      >
        <View testID="support-category-sheet">
          <Text style={s.sheetTitle}>CATEGORY</Text>
          {SUPPORT_CATEGORIES.map((item, index) => (
            <TouchableOpacity
              key={item.id}
              style={[s.sheetRow, index === 0 && s.sheetRowFirst]}
              onPress={() => {
                setCategory(item.id);
                setCategoryOpen(false);
              }}
              testID={`support-category-${item.id}`}
            >
              <Text
                style={[
                  s.sheetRowLabel,
                  category === item.id && { color: colors.amber },
                ]}
              >
                {item.label}
              </Text>
              {category === item.id ? (
                <Ionicons name="checkmark" size={18} color={colors.amber} />
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: "row",
      alignItems: "flex-start",
      paddingHorizontal: 12,
      paddingTop: 8,
      paddingBottom: 8,
      gap: 4,
    },
    backBtn: {
      padding: 8,
      marginTop: 2,
    },
    headerText: {
      flex: 1,
      paddingRight: 20,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 36,
      color: colors.text,
      letterSpacing: 2,
      lineHeight: 38,
    },
    sub: {
      fontFamily: fonts.mono,
      fontSize: 10,
      color: colors.muted,
      letterSpacing: 2,
      marginTop: 4,
    },
    body: {
      flex: 1,
    },
    bodyContent: {
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 32,
    },
    message: {
      minHeight: 140,
      paddingTop: 12,
      paddingBottom: 12,
    },
    minCount: {
      marginTop: 6,
      fontFamily: fonts.mono,
      fontSize: 11,
      color: colors.muted,
      textAlign: "right",
    },
    submit: {
      marginTop: 24,
    },
    label: {
      fontFamily: fonts.body,
      fontSize: 10,
      color: colors.muted,
      letterSpacing: 2,
      marginBottom: 8,
    },
    labelSpaced: {
      marginTop: 16,
    },
    input: {
      minHeight: 48,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      paddingHorizontal: 12,
      fontFamily: fonts.body,
      fontSize: 16,
      color: colors.text,
    },
    inputLocked: {
      color: colors.subtext,
    },
    select: {
      minHeight: 48,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      paddingHorizontal: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    selectValue: {
      flex: 1,
      fontFamily: fonts.body,
      fontSize: 16,
      color: colors.text,
    },
    selectPlaceholder: {
      color: colors.muted,
    },
    sheetTitle: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 1.4,
      color: colors.muted,
      marginBottom: 12,
    },
    sheetRow: {
      paddingVertical: 16,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    sheetRowFirst: {
      borderTopWidth: 0,
      paddingTop: 4,
    },
    sheetRowLabel: {
      fontFamily: fonts.bodySemi,
      fontSize: 16,
      color: colors.text,
    },
  });
}
