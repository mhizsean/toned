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
  category: SupportCategoryId | null,
  message: string,
): boolean {
  const trimmed = message.trim();
  return (
    username.trim().length > 0 &&
    category != null &&
    trimmed.length >= SUPPORT_MESSAGE_MIN &&
    trimmed.length <= SUPPORT_MESSAGE_MAX
  );
}

export function supportCategoryLabel(
  id: SupportCategoryId | null,
): string | null {
  if (!id) return null;
  return SUPPORT_CATEGORIES.find((item) => item.id === id)?.label ?? null;
}
