import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, TextInput, View } from "react-native";
import { router } from "expo-router";
import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthTextField from "../../components/auth/AuthTextField";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";
import AuthFooterLink from "../../components/auth/AuthFooterLink";
import PasswordStrengthMeter from "../../components/auth/PasswordStrengthMeter";
import { AUTH_ROUTES } from "../../constants/auth";
import { canSubmitChangePassword } from "../../utils/authForm";
import { useProfileStore } from "../../store/profileStore";

/** Signed-in change password: requires the current password. */
export default function ChangePasswordScreen() {
  const isSignedIn = useProfileStore((state) => state.isSignedIn);
  const profile = useProfileStore((state) => state.profile);

  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const newRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  useEffect(() => {
    if (!isSignedIn) {
      router.replace(AUTH_ROUTES.login);
    }
  }, [isSignedIn]);

  const canSubmit = useMemo(
    () => canSubmitChangePassword(currentPassword, password, confirmPassword),
    [currentPassword, password, confirmPassword],
  );
  const confirmError =
    confirmPassword.length > 0 && confirmPassword !== password
      ? "Passwords do not match"
      : undefined;
  const sameAsCurrentError =
    password.length > 0 &&
    currentPassword.length > 0 &&
    password === currentPassword
      ? "New password must be different"
      : undefined;

  if (!isSignedIn) {
    return null;
  }

  const handleSubmit = () => {
    if (!canSubmit || sameAsCurrentError) return;
    // UI stub until API is wired
    Alert.alert("Password updated", "Your password has been changed.", [
      { text: "OK", onPress: () => router.back() },
    ]);
  };

  return (
    <AuthScreenShell
      title="CHANGE PASSWORD"
      subtitle="Enter your current password, then choose a new one."
      testID="auth-change-password"
      cta={
        <AuthPrimaryButton
          label="UPDATE PASSWORD →"
          onPress={handleSubmit}
          disabled={!canSubmit || Boolean(sameAsCurrentError)}
          testID="auth-change-password-submit"
        />
      }
      footer={
        <AuthFooterLink
          prompt="Forgot it?"
          actionLabel="Reset with email"
          onPress={() =>
            router.push({
              pathname: AUTH_ROUTES.forgotPassword,
              params: profile?.email
                ? { email: profile.email }
                : undefined,
            })
          }
          testID="auth-change-password-forgot"
        />
      }
    >
      <AuthTextField
        label="CURRENT PASSWORD"
        value={currentPassword}
        onChangeText={setCurrentPassword}
        placeholder="Your current password"
        icon="lock-closed-outline"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="password"
        textContentType="password"
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => newRef.current?.focus()}
        testID="auth-change-password-current"
      />

      <View>
        <AuthTextField
          ref={newRef}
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
          error={sameAsCurrentError}
          onSubmitEditing={() => confirmRef.current?.focus()}
          testID="auth-change-password-new"
        />
        <PasswordStrengthMeter password={password} />
      </View>

      <AuthTextField
        ref={confirmRef}
        label="CONFIRM NEW PASSWORD"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        placeholder="Repeat your new password"
        icon="lock-closed-outline"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="password-new"
        textContentType="newPassword"
        returnKeyType="done"
        error={confirmError}
        onSubmitEditing={handleSubmit}
        testID="auth-change-password-confirm"
      />
    </AuthScreenShell>
  );
}
