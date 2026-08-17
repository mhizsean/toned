import { useMemo, useRef, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthTextField from "../../components/auth/AuthTextField";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";
import PasswordStrengthMeter from "../../components/auth/PasswordStrengthMeter";
import { AUTH_ROUTES } from "../../constants/auth";
import { fonts } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { MIN_PASSWORD_LENGTH } from "../../utils/authForm";
import { paramValue } from "../../utils/profile";
import { resetPassword } from "../../api/auth";
import { getErrorMessage } from "../../api/errors";
import { clearAuthTokens } from "../../api/tokenStorage";

/** Step 3 of forgot-password: set a new password after OTP. */
export default function NewPasswordScreen() {
  const { colors } = useTheme();
  const { email: emailParam } = useLocalSearchParams<{ email?: string }>();
  const email = paramValue(emailParam)?.trim();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const confirmRef = useRef<TextInput>(null);

  const canSubmit = useMemo(
    () =>
      password.length >= MIN_PASSWORD_LENGTH &&
      password === confirmPassword &&
      !submitting,
    [password, confirmPassword, submitting],
  );
  const confirmError =
    confirmPassword.length > 0 && confirmPassword !== password
      ? "Passwords do not match"
      : undefined;

  const handleSubmit = () => {
    if (
      password.length < MIN_PASSWORD_LENGTH ||
      password !== confirmPassword ||
      submitting
    ) {
      return;
    }
    void (async () => {
      setSubmitting(true);
      setError(undefined);
      try {
        await resetPassword({ password });
        await clearAuthTokens();
        router.replace({
          pathname: AUTH_ROUTES.login,
          params: email ? { email } : undefined,
        });
      } catch (err) {
        setError(getErrorMessage(err, "Could not update password"));
      } finally {
        setSubmitting(false);
      }
    })();
  };

  return (
    <AuthScreenShell
      title="NEW PASSWORD"
      subtitle="Choose a strong password for your account."
      progress={{ current: 3, total: 3 }}
      testID="auth-new-password"
      cta={
        <AuthPrimaryButton
          label={submitting ? "UPDATING…" : "UPDATE PASSWORD →"}
          onPress={handleSubmit}
          disabled={!canSubmit}
          testID="auth-new-password-submit"
        />
      }
    >
      <View>
        <AuthTextField
          label="NEW PASSWORD"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setError(undefined);
          }}
          placeholder="At least 8 characters"
          icon="lock-closed-outline"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="password-new"
          textContentType="newPassword"
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => confirmRef.current?.focus()}
          testID="auth-new-password-new"
        />
        <PasswordStrengthMeter password={password} />
      </View>

      <AuthTextField
        ref={confirmRef}
        label="CONFIRM PASSWORD"
        value={confirmPassword}
        onChangeText={(value) => {
          setConfirmPassword(value);
          setError(undefined);
        }}
        placeholder="Repeat your password"
        icon="lock-closed-outline"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="password-new"
        textContentType="newPassword"
        returnKeyType="done"
        error={confirmError}
        onSubmitEditing={handleSubmit}
        testID="auth-new-password-confirm"
      />
      {error ? (
        <Text
          style={[styles.error, { color: colors.destructive }]}
          testID="auth-new-password-error"
        >
          {error}
        </Text>
      ) : null}
    </AuthScreenShell>
  );
}

const styles = StyleSheet.create({
  error: {
    fontFamily: fonts.body,
    fontSize: 13,
    textAlign: "center",
  },
});
