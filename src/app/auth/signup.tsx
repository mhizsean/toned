import { useMemo, useRef, useState } from "react";
import { TextInput, View } from "react-native";
import { router } from "expo-router";
import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthTextField from "../../components/auth/AuthTextField";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";
import AuthFooterLink from "../../components/auth/AuthFooterLink";
import PasswordStrengthMeter from "../../components/auth/PasswordStrengthMeter";
import { AUTH_ROUTES } from "../../constants/auth";
import { canSubmitSignUp } from "../../utils/authForm";

export default function SignUpScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  const canSubmit = useMemo(
    () => canSubmitSignUp(email, password, confirmPassword),
    [email, password, confirmPassword],
  );
  const confirmError =
    confirmPassword.length > 0 && confirmPassword !== password
      ? "Passwords do not match"
      : undefined;

  const handleSubmit = () => {
    if (!canSubmit) return;
    router.push({
      pathname: AUTH_ROUTES.verify,
      params: { email: email.trim() },
    });
  };

  return (
    <AuthScreenShell
      title="CREATE ACCOUNT"
      subtitle="Join Toned. Train smarter."
      testID="auth-signup"
      cta={
        <AuthPrimaryButton
          label="CREATE ACCOUNT →"
          onPress={handleSubmit}
          disabled={!canSubmit}
          testID="auth-signup-submit"
        />
      }
      footer={
        <AuthFooterLink
          prompt="Already have an account?"
          actionLabel="Log In"
          onPress={() => router.replace(AUTH_ROUTES.login)}
          testID="auth-signup-login-link"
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
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => passwordRef.current?.focus()}
        testID="auth-signup-email"
      />

      <View>
        <AuthTextField
          ref={passwordRef}
          label="PASSWORD"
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
          testID="auth-signup-password"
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
        testID="auth-signup-confirm"
      />
    </AuthScreenShell>
  );
}
