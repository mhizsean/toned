export const SUPPORT_CATEGORIES = [
  { id: "bug", label: "Bug" },
  { id: "question", label: "Question" },
  { id: "feedback", label: "Feedback" },
  { id: "account", label: "Account" },
  { id: "other", label: "Other" },
] as const;

export type SupportCategoryId = (typeof SUPPORT_CATEGORIES)[number]["id"];

export function supportCategoryLabel(
  id: SupportCategoryId | null,
): string | null {
  if (!id) return null;
  return SUPPORT_CATEGORIES.find((item) => item.id === id)?.label ?? null;
}
