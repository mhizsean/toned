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
import { resendOtp, verifyOtp } from "../../api/auth";
import { getErrorMessage } from "../../api/errors";
import { useProfileStore } from "../../store/profileStore";
import {
  pullSignedInCloudData,
  syncLocalProfileFromMe,
} from "../../utils/sessionHydration";

export default function VerifyScreen() {
  const { colors } = useTheme();
  const signInLocal = useProfileStore((state) => state.signIn);
  const { email: emailParam, username: usernameParam } = useLocalSearchParams<{
    email?: string;
    username?: string;
  }>();
  const email = paramValue(emailParam)?.trim() || "";
  const username = paramValue(usernameParam)?.trim() || "";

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
        await verifyOtp({
          email,
          token: code,
          type: "signup",
          ...(username ? { username } : {}),
        });
        const hydrated = await syncLocalProfileFromMe(email);
        if (hydrated.status === "unauthorized") {
          setError("Session could not be verified. Please try again.");
          return;
        }
        if (hydrated.status === "unavailable") {
          await signInLocal({ email, username: username || undefined });
        }
        setSubmitting(false);
        await pullSignedInCloudData({ offerLocalMerge: true });
        router.push({
          pathname: AUTH_ROUTES.getToKnowYou,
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
        await resendOtp({ email, type: "signup" });
        setTimerKey((key) => key + 1);
      } catch (err) {
        setError(getErrorMessage(err, "Could not resend code"));
      }
    })();
  };

  return (
    <AuthScreenShell
      title="CHECK YOUR EMAIL"
      subtitle="We sent a 6-digit code to"
      accentText={email || "your email"}
      testID="auth-verify"
      cta={
        <AuthPrimaryButton
          label={submitting ? "VERIFYING…" : "VERIFY →"}
          onPress={handleSubmit}
          disabled={!canSubmit}
          testID="auth-verify-submit"
        />
      }
    >
      <View>
        <OtpCodeInput
          value={code}
          onChange={handleCodeChange}
          error={Boolean(error)}
          testID="auth-verify-code"
        />
        {error ? (
          <Text
            style={[styles.error, { color: colors.destructive }]}
            testID="auth-verify-error"
          >
            {error}
          </Text>
        ) : null}
        {!email ? (
          <Text style={[styles.demo, { color: colors.muted }]}>
            Demo: enter 123456 to continue
          </Text>
        ) : null}
        <Text style={[styles.timer, { color: colors.muted }]}>
          {expired
            ? "Code expired"
            : `Code expires in ${formatOtpExpiry(remaining)}`}
        </Text>
        <TouchableOpacity
          onPress={handleResend}
          testID="auth-verify-resend"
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
  demo: {
    marginTop: 8,
    fontFamily: fonts.mono,
    fontSize: 12,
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
