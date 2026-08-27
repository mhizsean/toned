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
  OTP_EXPIRY_SECONDS,
} from "../../utils/otp";
import { paramValue } from "../../utils/profile";
import { forgotPassword, verifyOtp } from "../../api/auth";
import { getErrorMessage } from "../../api/errors";

export default function ResetVerifyScreen() {
  const { colors } = useTheme();
  const { email: emailParam, notice: noticeParam } = useLocalSearchParams<{
    email?: string;
    notice?: string;
  }>();
  const email = paramValue(emailParam)?.trim() || "";
  const initialNotice = paramValue(noticeParam)?.trim() || "";
  const [notice, setNotice] = useState(initialNotice);

  const [code, setCode] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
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
    () => canSubmitOtp(code, remaining) && !submitting && Boolean(email),
    [code, remaining, submitting, email],
  );
  const expired = remaining <= 0;

  const handleCodeChange = (next: string) => {
    setCode(next);
    setError(undefined);
  };

  const handleSubmit = () => {
    if (!canSubmitOtp(code, remaining) || submitting || !email) return;
    void (async () => {
      setSubmitting(true);
      setError(undefined);
      try {
        await verifyOtp({ email, token: code, type: "recovery" });
        router.push({
          pathname: AUTH_ROUTES.newPassword,
          params: { email },
        });
      } catch (err) {
        setError(getErrorMessage(err, "That code isn't right"));
      } finally {
        setSubmitting(false);
      }
    })();
  };

  const handleResend = () => {
    if (!email || submitting) return;
    void (async () => {
      setError(undefined);
      setCode("");
      try {
        const result = await forgotPassword({ email });
        if (result.message) setNotice(result.message);
        setTimerKey((key) => key + 1);
      } catch (err) {
        setError(getErrorMessage(err, "Could not resend code"));
      }
    })();
  };

  return (
    <AuthScreenShell
      title="ENTER CODE"
      subtitle="We sent a 6-digit code to"
      accentText={email || "your email"}
      progress={{ current: 2, total: 3 }}
      testID="auth-reset-verify"
      cta={
        <AuthPrimaryButton
          label={submitting ? "CHECKING…" : "CONTINUE →"}
          onPress={handleSubmit}
          disabled={!canSubmit}
          testID="auth-reset-verify-submit"
        />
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
          <Text
            style={[styles.error, { color: colors.destructive }]}
            testID="auth-reset-verify-error"
          >
            {error}
          </Text>
        ) : notice ? (
          <Text
            style={[styles.notice, { color: colors.subtext }]}
            testID="auth-reset-verify-notice"
          >
            {notice}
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
  notice: {
    marginTop: 10,
    fontFamily: fonts.body,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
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
});
