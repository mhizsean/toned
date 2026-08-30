import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { goBack } from "../../utils/navigation";
import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthTextField from "../../components/auth/AuthTextField";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";
import AuthFooterLink from "../../components/auth/AuthFooterLink";
import PasswordStrengthMeter from "../../components/auth/PasswordStrengthMeter";
import { AUTH_ROUTES } from "../../constants/auth";
import { fonts } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { canSubmitChangePassword } from "../../utils/authForm";
import { useProfileStore } from "../../store/profileStore";
import { resetPassword, signIn } from "../../api/auth";
import { getErrorMessage } from "../../api/errors";

/** Signed-in change password: requires the current password. */
export default function ChangePasswordScreen() {
  const { colors } = useTheme();
  const isSignedIn = useProfileStore((state) => state.isSignedIn);
  const profile = useProfileStore((state) => state.profile);

  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const newRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  useEffect(() => {
    if (!isSignedIn) {
      router.replace(AUTH_ROUTES.login);
    }
  }, [isSignedIn]);

  const canSubmit = useMemo(
    () =>
      canSubmitChangePassword(currentPassword, password, confirmPassword) &&
      !submitting,
    [currentPassword, password, confirmPassword, submitting],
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
    if (!canSubmit || sameAsCurrentError || !profile?.email) return;
    void (async () => {
      setSubmitting(true);
      setError(undefined);
      try {
        await signIn({ email: profile.email, password: currentPassword });
        await resetPassword({ password });
        Alert.alert("Password updated", "Your password has been changed.", [
          { text: "OK", onPress: () => goBack("/settings") },
        ]);
      } catch (err) {
        setError(getErrorMessage(err, "Could not update password"));
      } finally {
        setSubmitting(false);
      }
    })();
  };

  return (
    <AuthScreenShell
      title="CHANGE PASSWORD"
      subtitle="Enter your current password, then choose a new one."
      testID="auth-change-password"
      cta={
        <AuthPrimaryButton
          label={submitting ? "UPDATING…" : "UPDATE PASSWORD →"}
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
        onChangeText={(value) => {
          setCurrentPassword(value);
          setError(undefined);
        }}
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
        onChangeText={(value) => {
          setConfirmPassword(value);
          setError(undefined);
        }}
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
      {error ? (
        <Text
          style={[styles.error, { color: colors.destructive }]}
          testID="auth-change-password-error"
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
