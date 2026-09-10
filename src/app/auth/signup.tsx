import { useMemo, useRef, useState } from "react";
import { Linking, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthTextField from "../../components/auth/AuthTextField";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";
import AuthFooterLink from "../../components/auth/AuthFooterLink";
import PasswordStrengthMeter from "../../components/auth/PasswordStrengthMeter";
import { AUTH_ROUTES } from "../../constants/auth";
import { PRIVACY_POLICY_URL, TERMS_URL } from "../../constants/links";
import { fonts } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { useUsernameAvailability } from "../../hooks/useUsernameAvailability";
import { canSubmitSignUp } from "../../utils/authForm";
import {
  formatUsernameInput,
  isValidUsername,
  USERNAME_HINT,
} from "../../utils/username";
import { signUp as apiSignUp } from "../../api/auth";
import { getErrorMessage } from "../../api/errors";
import { useProfileStore } from "../../store/profileStore";
import {
  pullSignedInCloudData,
  syncLocalProfileFromMe,
} from "../../utils/sessionHydration";

export default function SignUpScreen() {
  const { colors } = useTheme();
  const signInLocal = useProfileStore((state) => state.signIn);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const usernameRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);
  const usernameCheck = useUsernameAvailability(username);

  const usernameReady =
    usernameCheck.status === "available" || usernameCheck.status === "error";
  const canSubmit = useMemo(
    () =>
      canSubmitSignUp(email, password, confirmPassword, username) &&
      usernameReady &&
      !submitting,
    [email, password, confirmPassword, username, usernameReady, submitting],
  );
  const confirmError =
    confirmPassword.length > 0 && confirmPassword !== password
      ? "Passwords do not match"
      : undefined;

  const handleSubmit = () => {
    if (
      !canSubmitSignUp(email, password, confirmPassword, username) ||
      submitting ||
      (usernameCheck.status !== "available" && usernameCheck.status !== "error")
    )
      return;
    void (async () => {
      setSubmitting(true);
      setError(undefined);
      const trimmed = email.trim();
      const handle = formatUsernameInput(username);
      try {
        const session = await apiSignUp({
          email: trimmed,
          password,
          username: handle,
        });
        if (session.access_token) {
          const hydrated = await syncLocalProfileFromMe(trimmed);
          if (hydrated.status === "unauthorized") {
            setError("Session could not be verified. Please try again.");
            return;
          }
          if (hydrated.status === "unavailable") {
            await signInLocal({ email: trimmed, username: handle });
          }
          setSubmitting(false);
          await pullSignedInCloudData({ offerLocalMerge: true });
          router.push({
            pathname: AUTH_ROUTES.getToKnowYou,
            params: { email: trimmed },
          });
          return;
        }
        router.push({
          pathname: AUTH_ROUTES.verify,
          params: { email: trimmed, username: handle },
        });
      } catch (err) {
        setError(getErrorMessage(err, "Could not create account"));
      } finally {
        setSubmitting(false);
      }
    })();
  };

  return (
    <AuthScreenShell
      title="CREATE ACCOUNT"
      subtitle="Join Toned. Train smarter."
      onBack={() => router.replace("/settings")}
      testID="auth-signup"
      cta={
        <View style={styles.ctaBlock}>
          <Text style={[styles.legal, { color: colors.muted }]} testID="auth-signup-legal">
            By creating an account you agree to the{" "}
            <Text
              style={[styles.legalLink, { color: colors.amber }]}
              onPress={() => Linking.openURL(TERMS_URL)}
              accessibilityRole="link"
              accessibilityLabel="Terms"
            >
              Terms
            </Text>
            {" and "}
            <Text
              style={[styles.legalLink, { color: colors.amber }]}
              onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
              accessibilityRole="link"
              accessibilityLabel="Privacy Policy"
            >
              Privacy Policy
            </Text>
            .
          </Text>
          <AuthPrimaryButton
            label={submitting ? "CREATING…" : "CREATE ACCOUNT →"}
            onPress={handleSubmit}
            disabled={!canSubmit}
            testID="auth-signup-submit"
          />
        </View>
      }
      footer={
        <AuthFooterLink
          prompt="Already have an account?"
          actionLabel="Log In"
          onPress={() => router.push(AUTH_ROUTES.login)}
          testID="auth-signup-login-link"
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
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => usernameRef.current?.focus()}
        testID="auth-signup-email"
      />

      <View>
        <AuthTextField
          ref={usernameRef}
          label="USERNAME"
          value={username}
          onChangeText={(value) => {
            setUsername(formatUsernameInput(value));
            setError(undefined);
          }}
          placeholder="your_handle"
          icon="at-outline"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          textContentType="username"
          maxLength={20}
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => passwordRef.current?.focus()}
          error={
            username.length > 0 && !isValidUsername(username)
              ? USERNAME_HINT
              : usernameCheck.status === "taken"
                ? (usernameCheck.reason ?? "That username is taken")
                : undefined
          }
          testID="auth-signup-username"
        />
        {username.length === 0 ? (
          <Text
            style={[styles.hint, { color: colors.muted }]}
            testID="auth-signup-username-hint"
          >
            Unique. Letters, numbers, and underscores.
          </Text>
        ) : usernameCheck.status === "checking" ? (
          <Text
            style={[styles.hint, { color: colors.muted }]}
            testID="auth-signup-username-hint"
          >
            Checking…
          </Text>
        ) : usernameCheck.status === "available" ? (
          <Text
            style={[styles.hint, { color: colors.success }]}
            testID="auth-signup-username-hint"
          >
            Username is available
          </Text>
        ) : null}
      </View>

      <View>
        <AuthTextField
          ref={passwordRef}
          label="PASSWORD"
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
          testID="auth-signup-password"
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
        testID="auth-signup-confirm"
      />
      {error ? (
        <Text
          style={[styles.error, { color: colors.destructive }]}
          testID="auth-signup-error"
        >
          {error}
        </Text>
      ) : null}
    </AuthScreenShell>
  );
}

const styles = StyleSheet.create({
  ctaBlock: {
    gap: 12,
  },
  legal: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
  legalLink: {
    fontFamily: fonts.bodyMedium,
  },
  error: {
    fontFamily: fonts.body,
    fontSize: 13,
    textAlign: "center",
  },
  hint: {
    marginTop: 6,
    fontFamily: fonts.body,
    fontSize: 12,
  },
});
