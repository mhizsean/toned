import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";

export default function VerifyScreen() {
  return (
    <AuthScreenShell
      title="CHECK YOUR EMAIL"
      subtitle="We sent a 6-digit code to"
      testID="auth-verify"
      cta={
        <AuthPrimaryButton
          label="VERIFY →"
          onPress={() => {}}
          disabled
          testID="auth-verify-submit"
        />
      }
    />
  );
}
