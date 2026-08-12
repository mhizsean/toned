import { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import AuthTextField from "../auth/AuthTextField";
import { fonts, ColorScheme } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { sanitizeAge } from "../../utils/onboarding";

type Props = {
  name: string;
  email: string;
  age: string;
  onChangeName: (value: string) => void;
  onChangeEmail: (value: string) => void;
  onChangeAge: (value: string) => void;
};

export default function ProfilePersonalInfoSection({
  name,
  email,
  age,
  onChangeName,
  onChangeEmail,
  onChangeAge,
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
          label="EMAIL ADDRESS"
          value={email}
          onChangeText={onChangeEmail}
          placeholder="your@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          testID="profile-email"
        />
        <Text style={s.helper}>Changing email requires verification</Text>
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
