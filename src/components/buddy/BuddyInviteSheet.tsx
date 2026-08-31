import { useEffect, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { ColorScheme, fonts, radius } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import type { BuddyPerson } from "../../types/buddy";
import { isValidEmail } from "../../utils/authForm";
import {
  isCurrentUserPerson,
  personFromEmail,
  searchBuddyDirectory,
} from "../../utils/buddy";
import AuthPrimaryButton from "../auth/AuthPrimaryButton";
import AuthTextField from "../auth/AuthTextField";
import BottomSheet from "../BottomSheet";
import ProfileAvatar from "../ProfileAvatar";

export type BuddyInviteMode = "email" | "search";

type Props = {
  visible: boolean;
  mode: BuddyInviteMode;
  currentUser?: { email?: string | null; username?: string | null } | null;
  onClose: () => void;
  onSelectPerson: (person: BuddyPerson) => void;
};

export default function BuddyInviteSheet({
  visible,
  mode,
  currentUser,
  onClose,
  onSelectPerson,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [sheetMode, setSheetMode] = useState<BuddyInviteMode>(mode);
  const [email, setEmail] = useState("");
  const [query, setQuery] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>();

  useEffect(() => {
    if (!visible) return;
    setSheetMode(mode);
    setEmail("");
    setQuery("");
    setEmailError(undefined);
  }, [visible, mode]);

  const results = useMemo(() => {
    return searchBuddyDirectory(query).filter(
      (person) => !isCurrentUserPerson(person, currentUser),
    );
  }, [query, currentUser]);

  const sendEmailInvite = () => {
    const trimmed = email.trim();
    if (!isValidEmail(trimmed)) {
      setEmailError("Enter a valid email address");
      return;
    }
    const person = personFromEmail(trimmed);
    if (isCurrentUserPerson(person, currentUser)) {
      setEmailError("That's your email");
      return;
    }
    onSelectPerson(person);
  };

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
                : "Find someone by name or username."}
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
              disabled={!email.trim()}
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
              placeholder="Name or @username"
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
              {results.length === 0 ? (
                <Text style={s.empty}>No users found</Text>
              ) : (
                results.map((person) => (
                  <TouchableOpacity
                    key={person.id}
                    style={s.result}
                    onPress={() => onSelectPerson(person)}
                    activeOpacity={0.75}
                    testID={`buddy-result-${person.id}`}
                  >
                    <ProfileAvatar
                      name={person.name}
                      email={person.email || person.username}
                      avatarId={person.avatarId}
                      size={44}
                    />
                    <View style={s.resultCopy}>
                      <Text style={s.resultName}>{person.name}</Text>
                      <Text style={s.resultMeta}>
                        {person.username ? `@${person.username}` : person.email}
                      </Text>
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
