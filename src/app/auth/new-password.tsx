import { useMemo, useRef, useState } from "react";
import { TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthTextField from "../../components/auth/AuthTextField";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";
import PasswordStrengthMeter from "../../components/auth/PasswordStrengthMeter";
import { AUTH_ROUTES } from "../../constants/auth";
import { MIN_PASSWORD_LENGTH } from "../../utils/authForm";
import { paramValue } from "../../utils/profile";

/** Step 3 of forgot-password: set a new password after OTP. */
export default function NewPasswordScreen() {
  const { email: emailParam } = useLocalSearchParams<{ email?: string }>();
  const email = paramValue(emailParam)?.trim();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const confirmRef = useRef<TextInput>(null);

  const canSubmit = useMemo(
    () =>
      password.length >= MIN_PASSWORD_LENGTH && password === confirmPassword,
    [password, confirmPassword],
  );
  const confirmError =
    confirmPassword.length > 0 && confirmPassword !== password
      ? "Passwords do not match"
      : undefined;

  const handleSubmit = () => {
    if (!canSubmit) return;
    router.replace({
      pathname: AUTH_ROUTES.login,
      params: email ? { email } : undefined,
    });
  };

  return (
    <AuthScreenShell
      title="NEW PASSWORD"
      subtitle="Choose a strong password for your account."
      progress={{ current: 3, total: 3 }}
      testID="auth-new-password"
      cta={
        <AuthPrimaryButton
          label="UPDATE PASSWORD →"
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
          onChangeText={setPassword}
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
        onChangeText={setConfirmPassword}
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
    </AuthScreenShell>
  );
}
