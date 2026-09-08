import { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import AuthChoiceChips from "../auth/AuthChoiceChips";
import AuthTextField from "../auth/AuthTextField";
import { GENDER_OPTIONS, GenderId } from "../../constants/onboarding";
import { fonts, ColorScheme } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { sanitizeAge } from "../../utils/onboarding";
import {
  formatUsernameInput,
  isValidUsername,
  USERNAME_HINT,
} from "../../utils/username";

type Props = {
  name: string;
  username: string;
  email: string;
  age: string;
  gender: GenderId | null;
  usernameError?: string;
  usernameHint?: string;
  usernameHintTone?: "muted" | "success";
  onChangeName: (value: string) => void;
  onChangeUsername: (value: string) => void;
  onChangeAge: (value: string) => void;
  onChangeGender: (id: GenderId) => void;
};

export default function ProfilePersonalInfoSection({
  name,
  username,
  email,
  age,
  gender,
  usernameError,
  usernameHint,
  usernameHintTone = "muted",
  onChangeName,
  onChangeUsername,
  onChangeAge,
  onChangeGender,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.section} testID="profile-personal-info">
      <Text style={s.sectionTitle}>PERSONAL INFO</Text>

      <AuthTextField
        label="WHAT SHOULD WE CALL YOU?"
        value={name}
        onChangeText={onChangeName}
        placeholder="Nickname or first name"
        autoCapitalize="words"
        autoCorrect={false}
        testID="profile-name"
      />

      <View>
        <AuthTextField
          label="USERNAME"
          value={username}
          onChangeText={(value) => onChangeUsername(formatUsernameInput(value))}
          placeholder="your_handle"
          icon="at-outline"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          textContentType="username"
          maxLength={20}
          error={
            usernameError ??
            (username.length > 0 && !isValidUsername(username)
              ? USERNAME_HINT
              : undefined)
          }
          testID="profile-username"
        />
        <Text
          style={[
            s.helper,
            usernameHintTone === "success" && { color: colors.success },
          ]}
          testID="profile-username-hint"
        >
          {usernameHint ?? "Unique. This is shown on your account card."}
        </Text>
      </View>

      <View>
        <AuthTextField
          label="EMAIL ADDRESS"
          value={email}
          onChangeText={() => undefined}
          placeholder="your@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          editable={false}
          testID="profile-email"
        />
        <Text style={s.helper}>Email can’t be changed here</Text>
      </View>

      <AuthTextField
        label="AGE"
        value={age}
        onChangeText={(value) => onChangeAge(sanitizeAge(value))}
        placeholder="Your age"
        keyboardType="number-pad"
        maxLength={3}
        testID="profile-age"
      />

      <AuthChoiceChips
        label="GENDER (Optional)"
        options={GENDER_OPTIONS}
        selected={gender}
        onSelect={onChangeGender}
        testIDPrefix="profile-gender"
        variant="filled"
      />
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    section: {
      gap: 14,
    },
    sectionTitle: {
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      letterSpacing: 1.4,
      color: colors.muted,
    },
    helper: {
      marginTop: 6,
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.muted,
    },
  });
}
