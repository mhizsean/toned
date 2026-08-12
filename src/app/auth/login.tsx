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

export default function LoginScreen() {
  const { colors } = useTheme();
  const signIn = useProfileStore((state) => state.signIn);
  const { email: emailParam } = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(() => paramValue(emailParam)?.trim() ?? "");
  const [password, setPassword] = useState("");
  const passwordRef = useRef<TextInput>(null);

  const canSubmit = useMemo(
    () => canSubmitLogin(email, password),
    [email, password],
  );

  const handleSubmit = () => {
    if (!canSubmit) return;
    void (async () => {
      await signIn({ email: email.trim() });
      router.replace("/");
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
      testID="auth-login"
      cta={
        <AuthPrimaryButton
          label="LOG IN →"
          onPress={handleSubmit}
          disabled={!canSubmit}
          testID="auth-login-submit"
        />
      }
      footer={
        <AuthFooterLink
          prompt="Don't have an account?"
          actionLabel="Sign Up"
          onPress={() => router.replace(AUTH_ROUTES.signup)}
          testID="auth-login-signup-link"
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
        testID="auth-login-email"
      />

      <View>
        <AuthTextField
          ref={passwordRef}
          label="PASSWORD"
          value={password}
          onChangeText={setPassword}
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
  forgot: {
    alignSelf: "flex-end",
    marginTop: 10,
  },
  forgotLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
  },
});
