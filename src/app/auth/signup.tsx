import { router } from "expo-router";
import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";
import AuthFooterLink from "../../components/auth/AuthFooterLink";
import { AUTH_ROUTES } from "../../constants/auth";

export default function SignUpScreen() {
  return (
    <AuthScreenShell
      title="CREATE ACCOUNT"
      subtitle="Join Toned. Train smarter."
      testID="auth-signup"
      cta={
        <AuthPrimaryButton
          label="CREATE ACCOUNT →"
          onPress={() => {}}
          disabled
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
    />
  );
}
