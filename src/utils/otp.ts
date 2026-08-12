export const OTP_LENGTH = 6;
export const DEMO_OTP = "123456";
export const OTP_EXPIRY_SECONDS = 5 * 60;

export function sanitizeOtp(value: string, length = OTP_LENGTH): string {
  return value.replace(/\D/g, "").slice(0, length);
}

export function formatOtpExpiry(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function isDemoOtp(code: string): boolean {
  return code === DEMO_OTP;
}

export function canSubmitOtp(code: string, remainingSeconds: number): boolean {
  return code.length === OTP_LENGTH && remainingSeconds > 0;
}
