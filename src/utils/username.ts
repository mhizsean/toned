export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
export const USERNAME_HINT =
  "3–20 characters, start with a letter, letters/numbers/underscores only";

const USERNAME_PATTERN = /^[a-z][a-z0-9_]{2,19}$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

export function isValidUsername(value: string): boolean {
  return USERNAME_PATTERN.test(normalizeUsername(value));
}

export function formatUsernameInput(raw: string): string {
  return normalizeUsername(raw).slice(0, USERNAME_MAX);
}

export function isEmailDerivedName(name: string, email?: string | null): boolean {
  const local = email?.trim().split("@")[0] ?? "";
  if (!name.trim() || !local) return false;
  return name.trim().toLowerCase() === local.toLowerCase();
}

export function profileDisplayName(profile: {
  username?: string | null;
  name?: string | null;
  email?: string | null;
}): string {
  const name = profile.name?.trim() ?? "";
  const username = profile.username?.trim();
  if (name && !isEmailDerivedName(name, profile.email)) return name;
  if (username) return `@${username}`;
  return "Athlete";
}

export function profileDisplayHandle(profile: {
  username?: string | null;
}): string | undefined {
  const username = profile.username?.trim();
  return username ? `@${username}` : undefined;
}
