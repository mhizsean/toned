import { useMemo, useRef, useState } from "react";
import { TextInput } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthTextField from "../../components/auth/AuthTextField";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";
import TrainingGoalGrid from "../../components/auth/TrainingGoalGrid";
import { AUTH_ROUTES } from "../../constants/auth";
import { TrainingGoalId } from "../../constants/onboarding";
import {
  canSubmitGetToKnowYou,
  sanitizeAge,
  toggleTrainingGoal,
} from "../../utils/onboarding";
import { paramValue } from "../../utils/profile";
import { PROFILE_HINTS } from "../../content/profileHints";

export default function GetToKnowYouScreen() {
  const { email: emailParam } = useLocalSearchParams<{ email?: string }>();
  const email = paramValue(emailParam)?.trim() ?? "";
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [goals, setGoals] = useState<TrainingGoalId[]>([]);
  const ageRef = useRef<TextInput>(null);

  const canSubmit = useMemo(
    () => canSubmitGetToKnowYou(name, goals),
    [name, goals],
  );

  const handleSubmit = () => {
    if (!canSubmit) return;
    router.push({
      pathname: AUTH_ROUTES.moreAboutYou,
      params: {
        email,
        name: name.trim(),
        age: age.trim(),
        goals: goals.join(","),
      },
    });
  };

  return (
    <AuthScreenShell
      title="LET'S GET TO KNOW YOU"
      subtitle={PROFILE_HINTS.onboardingStep1}
      showBack={false}
      progress={{ current: 1, total: 2 }}
      testID="auth-get-to-know-you"
      cta={
        <AuthPrimaryButton
          label="NEXT →"
          onPress={handleSubmit}
          disabled={!canSubmit}
          testID="auth-get-to-know-you-submit"
        />
      }
    >
      <AuthTextField
        label="WHAT SHOULD WE CALL YOU?"
        value={name}
        onChangeText={setName}
        placeholder="Nickname or first name"
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => ageRef.current?.focus()}
        testID="auth-onboarding-name"
      />

      <AuthTextField
        ref={ageRef}
        label="HOW OLD ARE YOU?"
        value={age}
        onChangeText={(value) => setAge(sanitizeAge(value))}
        placeholder="Your age"
        optional
        keyboardType="number-pad"
        returnKeyType="done"
        maxLength={3}
        testID="auth-onboarding-age"
      />

      <TrainingGoalGrid
        selected={goals}
        onToggle={(id) => setGoals((current) => toggleTrainingGoal(current, id))}
      />
    </AuthScreenShell>
  );
}
