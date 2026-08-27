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
import { forgotPassword } from "../../api/auth";
import { getErrorMessage } from "../../api/errors";

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const { email: emailParam } = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(() => paramValue(emailParam)?.trim() ?? "");
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = useMemo(
    () => isValidEmail(email) && !submitting,
    [email, submitting],
  );

  const handleSubmit = () => {
    if (!isValidEmail(email) || submitting) return;
    void (async () => {
      setSubmitting(true);
      setError(undefined);
      const trimmed = email.trim();
      try {
        const result = await forgotPassword({ email: trimmed });
        router.push({
          pathname: AUTH_ROUTES.resetVerify,
          params: {
            email: trimmed,
            notice: result.message,
          },
        });
      } catch (err) {
        setError(getErrorMessage(err, "Could not send reset code"));
      } finally {
        setSubmitting(false);
      }
    })();
  };

  return (
    <AuthScreenShell
      title="RESET PASSWORD"
      subtitle="Enter the email on your account. We’ll send a 6-digit code."
      progress={{ current: 1, total: 3 }}
      testID="auth-forgot"
      cta={
        <AuthPrimaryButton
          label={submitting ? "SENDING…" : "SEND CODE →"}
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
        onChangeText={(value) => {
          setEmail(value);
          setError(undefined);
        }}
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
      {error ? (
        <Text
          style={[styles.error, { color: colors.destructive }]}
          testID="auth-forgot-error"
        >
          {error}
        </Text>
      ) : null}
      <Text style={[styles.helper, { color: colors.muted }]}>
        For your security, we won’t say whether that email is registered.
      </Text>
    </AuthScreenShell>
  );
}

const styles = StyleSheet.create({
  error: {
    fontFamily: fonts.body,
    fontSize: 13,
  },
  helper: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
});
