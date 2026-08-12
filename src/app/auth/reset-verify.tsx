import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import AuthScreenShell from "../../components/auth/AuthScreenShell";
import AuthPrimaryButton from "../../components/auth/AuthPrimaryButton";
import OtpCodeInput from "../../components/auth/OtpCodeInput";
import { AUTH_ROUTES } from "../../constants/auth";
import { fonts } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import {
  canSubmitOtp,
  formatOtpExpiry,
  isDemoOtp,
  OTP_EXPIRY_SECONDS,
} from "../../utils/otp";
import { paramValue } from "../../utils/profile";

export default function ResetVerifyScreen() {
  const { colors } = useTheme();
  const { email: emailParam } = useLocalSearchParams<{ email?: string }>();
  const email = paramValue(emailParam)?.trim() || "your email";

  const [code, setCode] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [timerKey, setTimerKey] = useState(0);
  const [remaining, setRemaining] = useState(OTP_EXPIRY_SECONDS);

  useEffect(() => {
    setRemaining(OTP_EXPIRY_SECONDS);
    const id = setInterval(() => {
      setRemaining((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [timerKey]);

  const canSubmit = useMemo(
    () => canSubmitOtp(code, remaining),
    [code, remaining],
  );
  const expired = remaining <= 0;

  const handleCodeChange = (next: string) => {
    setCode(next);
    setError(undefined);
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    if (!isDemoOtp(code)) {
      setError("That code isn't right");
      return;
    }
    router.push({
      pathname: AUTH_ROUTES.newPassword,
      params: { email },
    });
  };

  const handleResend = () => {
    setError(undefined);
    setCode("");
    setTimerKey((key) => key + 1);
  };

  return (
    <AuthScreenShell
      title="ENTER CODE"
      subtitle="We sent a 6-digit code to"
      accentText={email}
      progress={{ current: 2, total: 3 }}
      testID="auth-reset-verify"
      cta={
        <AuthPrimaryButton
          label="CONTINUE →"
          onPress={handleSubmit}
          disabled={!canSubmit}
          testID="auth-reset-verify-submit"
        />
      }
      footer={
        <Text style={[styles.demo, { color: colors.muted }]}>
          Demo: enter 123456 to continue
        </Text>
      }
    >
      <View>
        <OtpCodeInput
          value={code}
          onChange={handleCodeChange}
          error={Boolean(error)}
          testID="auth-reset-verify-code"
        />
        {error ? (
          <Text style={[styles.error, { color: colors.destructive }]}>
            {error}
          </Text>
        ) : null}
        <Text style={[styles.timer, { color: colors.muted }]}>
          {expired
            ? "Code expired"
            : `Code expires in ${formatOtpExpiry(remaining)}`}
        </Text>
        <TouchableOpacity
          onPress={handleResend}
          testID="auth-reset-verify-resend"
          accessibilityRole="button"
          accessibilityLabel="Resend code"
          style={styles.resend}
        >
          <Text
            style={[
              styles.resendLabel,
              { color: expired ? colors.amber : colors.subtext },
            ]}
          >
            Resend code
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
    textAlign: "center",
  },
  timer: {
    marginTop: 16,
    fontFamily: fonts.body,
    fontSize: 13,
    textAlign: "center",
  },
  resend: {
    marginTop: 8,
    alignSelf: "center",
  },
  resendLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
  },
  demo: {
    fontFamily: fonts.body,
    fontSize: 12,
    textAlign: "center",
  },
});
