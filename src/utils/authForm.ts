import { isValidUsername } from "./username";

export const MIN_PASSWORD_LENGTH = 8;

export type PasswordStrength = "empty" | "weak" | "moderate" | "strong";

export const PASSWORD_STRENGTH_BARS: Record<
  Exclude<PasswordStrength, "empty">,
  number
> = {
  weak: 1,
  moderate: 2,
  strong: 3,
};

export const PASSWORD_STRENGTH_LABEL: Record<
  Exclude<PasswordStrength, "empty">,
  string
> = {
  weak: "Weak",
  moderate: "Moderate",
  strong: "Strong",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

export function getPasswordStrength(password: string): PasswordStrength {
  if (!password) return "empty";
  if (password.length < MIN_PASSWORD_LENGTH) return "weak";

  const variety =
    Number(/[a-z]/.test(password)) +
    Number(/[A-Z]/.test(password)) +
    Number(/\d/.test(password)) +
    Number(/[^A-Za-z0-9]/.test(password));

  if (variety >= 3 || password.length >= 12) return "strong";
  return "moderate";
}

export function canSubmitSignUp(
  email: string,
  password: string,
  confirmPassword: string,
  username = "",
): boolean {
  return (
    isValidEmail(email) &&
    isValidUsername(username) &&
    password.length >= MIN_PASSWORD_LENGTH &&
    password === confirmPassword
  );
}

export function canSubmitLogin(email: string, password: string): boolean {
  return isValidEmail(email) && password.length > 0;
}

export function canSubmitChangePassword(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
): boolean {
  return (
    currentPassword.length > 0 &&
    newPassword.length >= MIN_PASSWORD_LENGTH &&
    newPassword === confirmPassword &&
    newPassword !== currentPassword
  );
}
