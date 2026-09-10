import { useMemo, useRef, useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthTextField from "../../components/auth/AuthTextField";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";
import AuthFooterLink from "../../components/auth/AuthFooterLink";
import { AUTH_ROUTES } from "../../constants/auth";
import { fonts } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { canSubmitLogin } from "../../utils/authForm";
import { useProfileStore } from "../../store/profileStore";
import { paramValue } from "../../utils/profile";
import { signIn as apiSignIn } from "../../api/auth";
import { getErrorMessage } from "../../api/errors";
import {
  pullSignedInCloudData,
  syncLocalProfileFromMe,
} from "../../utils/sessionHydration";

export default function LoginScreen() {
  const { colors } = useTheme();
  const signInLocal = useProfileStore((state) => state.signIn);
  const { email: emailParam } = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(() => paramValue(emailParam)?.trim() ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const passwordRef = useRef<TextInput>(null);

  const canSubmit = useMemo(
    () => canSubmitLogin(email, password) && !submitting,
    [email, password, submitting],
  );

  const handleSubmit = () => {
    if (!canSubmitLogin(email, password) || submitting) return;
    void (async () => {
      setSubmitting(true);
      setError(undefined);
      try {
        const trimmed = email.trim();
        await apiSignIn({ email: trimmed, password });
        const hydrated = await syncLocalProfileFromMe(trimmed);
        if (hydrated.status === "unauthorized") {
          setError("Session could not be verified. Please try again.");
          return;
        }
        if (hydrated.status === "unavailable") {
          await signInLocal({ email: trimmed });
        }
        setSubmitting(false);
        await pullSignedInCloudData({ offerLocalMerge: true });
        router.replace("/");
      } catch (err) {
        setError(getErrorMessage(err, "Could not sign in"));
      } finally {
        setSubmitting(false);
      }
    })();
  };

  const handleForgotPassword = () => {
    router.push({
      pathname: AUTH_ROUTES.forgotPassword,
      params: email.trim() ? { email: email.trim() } : undefined,
    });
  };

  return (
    <AuthScreenShell
      title="WELCOME BACK"
      subtitle="Good to have you back."
      onBack={() => router.replace("/settings")}
      testID="auth-login"
      cta={
        <AuthPrimaryButton
          label={submitting ? "LOGGING IN…" : "LOG IN →"}
          onPress={handleSubmit}
          disabled={!canSubmit}
          testID="auth-login-submit"
        />
      }
      footer={
        <AuthFooterLink
          prompt="Don't have an account?"
          actionLabel="Sign Up"
          onPress={() => router.push(AUTH_ROUTES.signup)}
          testID="auth-login-signup-link"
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
        onSubmitEditing={() => passwordRef.current?.focus()}
        testID="auth-login-email"
      />

      <View>
        <AuthTextField
          ref={passwordRef}
          label="PASSWORD"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setError(undefined);
          }}
          placeholder="Your password"
          icon="lock-closed-outline"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="password"
          textContentType="password"
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
          testID="auth-login-password"
        />
        {error ? (
          <Text
            style={[styles.error, { color: colors.destructive }]}
            testID="auth-login-error"
          >
            {error}
          </Text>
        ) : null}
        <TouchableOpacity
          onPress={handleForgotPassword}
          style={styles.forgot}
          testID="auth-login-forgot"
          accessibilityRole="link"
          accessibilityLabel="Forgot password?"
        >
          <Text style={[styles.forgotLabel, { color: colors.amber }]}>
            Forgot password?
          </Text>
        </TouchableOpacity>
      </View>
    </AuthScreenShell>
  );
}

const styles = StyleSheet.create({
  error: {
    marginTop: 10,
    fontFamily: fonts.body,
    fontSize: 13,
  },
  forgot: {
    alignSelf: "flex-end",
    marginTop: 10,
  },
  forgotLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
  },
});
