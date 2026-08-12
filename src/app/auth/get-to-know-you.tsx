import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";

export default function GetToKnowYouScreen() {
  return (
    <AuthScreenShell
      title="LET'S GET TO KNOW YOU"
      subtitle="This helps us personalise your experience"
      showBack={false}
      progress={{ current: 1, total: 2 }}
      testID="auth-get-to-know-you"
      cta={
        <AuthPrimaryButton
          label="NEXT →"
          onPress={() => {}}
          disabled
          testID="auth-get-to-know-you-submit"
        />
      }
    />
  );
}
