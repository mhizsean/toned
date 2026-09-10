import { isValidEmail } from "../utils/authForm";

export const SUPPORT_CATEGORIES = [
  { id: "bug", label: "Bug" },
  { id: "question", label: "Question" },
  { id: "feedback", label: "Feedback" },
  { id: "account", label: "Account" },
  { id: "other", label: "Other" },
] as const;

export type SupportCategoryId = (typeof SUPPORT_CATEGORIES)[number]["id"];

export const SUPPORT_MESSAGE_MIN = 8;
export const SUPPORT_MESSAGE_MAX = 4000;

export function canSubmitSupport(
  username: string,
  email: string,
  category: SupportCategoryId | null,
  message: string,
): boolean {
  const trimmed = message.trim();
  return (
    username.trim().length > 0 &&
    isValidEmail(email) &&
    category != null &&
    trimmed.length >= SUPPORT_MESSAGE_MIN &&
    trimmed.length <= SUPPORT_MESSAGE_MAX
  );
}
