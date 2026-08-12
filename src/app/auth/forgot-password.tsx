import { useMemo, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthTextField from "../../components/auth/AuthTextField";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";
import AuthFooterLink from "../../components/auth/AuthFooterLink";
import { AUTH_ROUTES } from "../../constants/auth";
import { fonts } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { isValidEmail } from "../../utils/authForm";
import { paramValue } from "../../utils/profile";

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const { email: emailParam } = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(() => paramValue(emailParam)?.trim() ?? "");

  const canSubmit = useMemo(() => isValidEmail(email), [email]);

  const handleSubmit = () => {
    if (!canSubmit) return;
    router.push({
      pathname: AUTH_ROUTES.resetVerify,
      params: { email: email.trim() },
    });
  };

  return (
    <AuthScreenShell
      title="RESET PASSWORD"
      subtitle="Enter the email on your account. We’ll send a 6-digit code."
      progress={{ current: 1, total: 3 }}
      testID="auth-forgot"
      cta={
        <AuthPrimaryButton
          label="SEND CODE →"
          onPress={handleSubmit}
          disabled={!canSubmit}
          testID="auth-forgot-submit"
        />
      }
      footer={
        <AuthFooterLink
          prompt="Remembered it?"
          actionLabel="Log In"
          onPress={() => router.replace(AUTH_ROUTES.login)}
          testID="auth-forgot-login-link"
        />
      }
    >
      <AuthTextField
        label="EMAIL ADDRESS"
        value={email}
        onChangeText={setEmail}
        placeholder="your@email.com"
        icon="mail-outline"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="done"
        onSubmitEditing={handleSubmit}
        testID="auth-forgot-email"
      />
      <Text style={[styles.helper, { color: colors.muted }]}>
        For your security, we won’t say whether that email is registered.
      </Text>
    </AuthScreenShell>
  );
}

const styles = StyleSheet.create({
  helper: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
});
