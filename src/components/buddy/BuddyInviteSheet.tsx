import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { searchBuddies, type BuddyInviteTarget } from "../../api/buddy";
import { getErrorMessage } from "../../api/errors";
import { ColorScheme, fonts, radius } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import type { BuddyPerson } from "../../types/buddy";
import { isValidEmail } from "../../utils/authForm";
import { isCurrentUserPerson } from "../../utils/buddy";
import AuthPrimaryButton from "../auth/AuthPrimaryButton";
import AuthTextField from "../auth/AuthTextField";
import BottomSheet from "../BottomSheet";
import ProfileAvatar from "../ProfileAvatar";

export type BuddyInviteMode = "email" | "search";

export const BUDDY_SEARCH_DEBOUNCE_MS = 300;

export type BuddyInviteSheetProps = {
  visible: boolean;
  mode: BuddyInviteMode;
  currentUser?: { email?: string | null; username?: string | null } | null;
  onClose: () => void;
  onInvite: (target: BuddyInviteTarget) => Promise<void>;
};

export default function BuddyInviteSheet({
  visible,
  mode,
  currentUser,
  onClose,
  onInvite,
}: BuddyInviteSheetProps) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [sheetMode, setSheetMode] = useState<BuddyInviteMode>(mode);
  const [email, setEmail] = useState("");
  const [query, setQuery] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>();
  const [results, setResults] = useState<BuddyPerson[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSheetMode(mode);
    setEmail("");
    setQuery("");
    setEmailError(undefined);
    setResults([]);
    setSearching(false);
    setSearchError(undefined);
    setSubmitting(false);
  }, [visible, mode]);

  useEffect(() => {
    if (!visible || sheetMode !== "search") return;

    const q = query.trim();
    if (!q) {
      setResults([]);
      setSearching(false);
      setSearchError(undefined);
      return;
    }

    let cancelled = false;
    setSearching(true);
    setSearchError(undefined);
    const timer = setTimeout(() => {
      searchBuddies(q)
        .then((res) => {
          if (cancelled) return;
          setResults(
            res.users.filter(
              (person) => !isCurrentUserPerson(person, currentUser),
            ),
          );
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          setResults([]);
          setSearchError(
            getErrorMessage(error, "Couldn't search right now"),
          );
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, BUDDY_SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, visible, sheetMode, currentUser]);

  const sendEmailInvite = async () => {
    const trimmed = email.trim();
    if (!isValidEmail(trimmed)) {
      setEmailError("Enter a valid email address");
      return;
    }
    if (
      isCurrentUserPerson(
        { email: trimmed, username: "" },
        currentUser,
      )
    ) {
      setEmailError("That's your email");
      return;
    }
    try {
      setSubmitting(true);
      await onInvite({ email: trimmed });
    } catch (error) {
      setEmailError(getErrorMessage(error, "Couldn't send invite"));
    } finally {
      setSubmitting(false);
    }
  };

  const inviteFromResult = async (person: BuddyPerson) => {
    if (!person.username.trim()) {
      setSearchError("Invite this person by email instead");
      return;
    }
    try {
      setSubmitting(true);
      await onInvite({ username: person.username });
    } catch (error) {
      setSearchError(getErrorMessage(error, "Couldn't send invite"));
    } finally {
      setSubmitting(false);
    }
  };

  const trimmedQuery = query.trim();
  const emptyCopy = !trimmedQuery
    ? "Type a name, username, or email"
    : searching
      ? "Searching…"
      : searchError
        ? searchError
        : "No users found";

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      maxHeight="85%"
      fitContent={sheetMode === "email"}
    >
      <View style={s.container} testID="buddy-invite-sheet">
        <View style={s.header}>
          <View style={s.headerCopy}>
            <Text style={s.title}>
              {sheetMode === "email" ? "INVITE BY EMAIL" : "SEARCH FOR USERS"}
            </Text>
            <Text style={s.subtitle}>
              {sheetMode === "email"
                ? "Send an invite to their email address."
                : "Find someone by name, username, or exact email."}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel="Close"
            testID="buddy-invite-close"
          >
            <Text style={s.done}>DONE</Text>
          </TouchableOpacity>
        </View>

        {sheetMode === "email" ? (
          <View style={s.emailBlock}>
            <AuthTextField
              label="EMAIL"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                setEmailError(undefined);
              }}
              placeholder="friend@email.com"
              icon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="send"
              onSubmitEditing={sendEmailInvite}
              error={emailError}
              testID="buddy-invite-email"
            />
            <AuthPrimaryButton
              label="Send invite"
              onPress={sendEmailInvite}
              disabled={!email.trim() || submitting}
              testID="buddy-send-email-invite"
            />
            <TouchableOpacity
              onPress={() => setSheetMode("search")}
              testID="buddy-invite-switch-search"
              accessibilityRole="button"
            >
              <Text style={s.switch}>Or search for users</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={s.searchBlock}>
            <AuthTextField
              label="SEARCH"
              value={query}
              onChangeText={setQuery}
              placeholder="Name, @username, or email"
              icon="search-outline"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              testID="buddy-search-input"
            />
            <ScrollView
              style={s.list}
              contentContainerStyle={s.listContent}
              keyboardShouldPersistTaps="handled"
              testID="buddy-search-results"
            >
              {searching && results.length === 0 ? (
                <View style={s.loading} testID="buddy-search-loading">
                  <ActivityIndicator color={colors.amber} />
                  <Text style={s.empty}>{emptyCopy}</Text>
                </View>
              ) : results.length === 0 ? (
                <Text
                  style={s.empty}
                  testID={
                    searchError ? "buddy-search-error" : "buddy-search-empty"
                  }
                >
                  {emptyCopy}
                </Text>
              ) : (
                results.map((person) => (
                  <TouchableOpacity
                    key={person.id}
                    style={s.result}
                    onPress={() => void inviteFromResult(person)}
                    disabled={submitting}
                    activeOpacity={0.75}
                    testID={`buddy-result-${person.id}`}
                  >
                    <ProfileAvatar
                      name={person.name}
                      email={person.username}
                      avatarId={person.avatarId}
                      size={44}
                    />
                    <View style={s.resultCopy}>
                      <Text style={s.resultName}>{person.name}</Text>
                      {person.username ? (
                        <Text style={s.resultMeta}>@{person.username}</Text>
                      ) : null}
                    </View>
                    {person.invitedYou ? (
                      <Text style={s.invitedYou}>Invited you</Text>
                    ) : (
                      <Text style={s.inviteLink}>Invite</Text>
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        )}
      </View>
    </BottomSheet>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    container: {
      flexGrow: 1,
      minHeight: 0,
    },
    header: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: 16,
      marginBottom: 20,
    },
    headerCopy: {
      flex: 1,
      gap: 6,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 28,
      lineHeight: 30,
      letterSpacing: 1,
      color: colors.text,
    },
    subtitle: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.subtext,
    },
    done: {
      fontFamily: fonts.bodySemi,
      fontSize: 13,
      letterSpacing: 1,
      color: colors.amber,
      marginTop: 4,
    },
    emailBlock: {
      gap: 16,
      paddingBottom: 8,
    },
    switch: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.subtext,
      textAlign: "center",
    },
    searchBlock: {
      flex: 1,
      minHeight: 0,
      gap: 16,
    },
    list: {
      flex: 1,
    },
    listContent: {
      paddingBottom: 12,
      gap: 8,
    },
    empty: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.muted,
      textAlign: "center",
      paddingVertical: 24,
    },
    loading: {
      alignItems: "center",
      paddingTop: 12,
      gap: 12,
    },
    result: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: colors.background,
      borderRadius: radius.lg,
      paddingHorizontal: 12,
      paddingVertical: 12,
    },
    resultCopy: {
      flex: 1,
      minWidth: 0,
    },
    resultName: {
      fontFamily: fonts.bodySemi,
      fontSize: 15,
      color: colors.text,
    },
    resultMeta: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.subtext,
      marginTop: 2,
    },
    invitedYou: {
      fontFamily: fonts.bodyMedium,
      fontSize: 12,
      color: colors.amber,
    },
    inviteLink: {
      fontFamily: fonts.bodyMedium,
      fontSize: 12,
      color: colors.subtext,
    },
  });
}
