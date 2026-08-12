import { router } from "expo-router";
import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";
import AuthFooterLink from "../../components/auth/AuthFooterLink";
import { AUTH_ROUTES } from "../../constants/auth";

export default function LoginScreen() {
  return (
    <AuthScreenShell
      title="WELCOME BACK"
      subtitle="Good to have you back."
      testID="auth-login"
      cta={
        <AuthPrimaryButton
          label="LOG IN →"
          onPress={() => {}}
          disabled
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
    />
  );
}
