import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";

export default function MoreAboutYouScreen() {
  return (
    <AuthScreenShell
      title="A BIT MORE ABOUT YOU"
      subtitle="Optional but helpful"
      showBack={false}
      progress={{ current: 2, total: 2 }}
      testID="auth-more-about-you"
      cta={
        <AuthPrimaryButton
          label="LET'S GO →"
          onPress={() => {}}
          disabled
          testID="auth-more-about-you-submit"
        />
      }
    />
  );
}
