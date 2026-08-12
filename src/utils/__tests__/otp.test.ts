import { describe, expect, it } from "@jest/globals";
import {
  canSubmitOtp,
  DEMO_OTP,
  formatOtpExpiry,
  isDemoOtp,
  sanitizeOtp,
} from "../otp";

describe("sanitizeOtp", () => {
  it("keeps only digits up to the code length", () => {
    expect(sanitizeOtp("12a34b")).toBe("1234");
    expect(sanitizeOtp("123456789")).toBe("123456");
  });
});

describe("formatOtpExpiry", () => {
  it("formats minutes and zero-padded seconds", () => {
    expect(formatOtpExpiry(300)).toBe("5:00");
    expect(formatOtpExpiry(247)).toBe("4:07");
    expect(formatOtpExpiry(0)).toBe("0:00");
  });
});

describe("otp submit", () => {
  it("accepts the demo code", () => {
    expect(isDemoOtp(DEMO_OTP)).toBe(true);
    expect(isDemoOtp("000000")).toBe(false);
  });

  it("requires six digits before expiry", () => {
    expect(canSubmitOtp("123456", 10)).toBe(true);
    expect(canSubmitOtp("12345", 10)).toBe(false);
    expect(canSubmitOtp("123456", 0)).toBe(false);
  });
});
