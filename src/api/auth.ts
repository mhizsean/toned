import { apiRequest } from "./client";
import { isApiError } from "./errors";
import {
  clearAuthTokens,
  getRefreshToken,
  setAuthTokens,
} from "./tokenStorage";
import type {
  AuthMeResponse,
  AuthSessionResponse,
  ForgotPasswordRequest,
  MessageResponse,
  RefreshTokenRequest,
  ResendOtpRequest,
  ResetPasswordRequest,
  SignInRequest,
  SignUpRequest,
  UsernameAvailableResponse,
  VerifyOtpRequest,
} from "./types/auth";

export type HydrateSessionResult =
  | { status: "ok"; user: AuthMeResponse["user"] }
  | { status: "unauthorized" }
  | { status: "unavailable" };

export type RestoreSessionResult =
  | { status: "ok"; session: AuthSessionResponse }
  | { status: "none" }
  | { status: "unauthorized" }
  | { status: "unavailable" };

async function persistSession(session: AuthSessionResponse): Promise<AuthSessionResponse> {
  if (session.access_token) {
    await setAuthTokens({
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
    });
  }
  return session;
}

export async function signUp(body: SignUpRequest): Promise<AuthSessionResponse> {
  const session = await apiRequest<AuthSessionResponse>("/auth/signup", {
    method: "POST",
    body,
    auth: false,
  });
  return persistSession(session);
}

export async function signIn(body: SignInRequest): Promise<AuthSessionResponse> {
  const session = await apiRequest<AuthSessionResponse>("/auth/signin", {
    method: "POST",
    body,
    auth: false,
  });
  return persistSession(session);
}

export async function verifyOtp(
  body: VerifyOtpRequest,
): Promise<AuthSessionResponse> {
  const session = await apiRequest<AuthSessionResponse>("/auth/verify", {
    method: "POST",
    body: {
      type: "signup",
      ...body,
    },
    auth: false,
  });
  return persistSession(session);
}

export async function resendOtp(body: ResendOtpRequest): Promise<MessageResponse> {
  return apiRequest<MessageResponse>("/auth/resend", {
    method: "POST",
    body: {
      type: "signup",
      ...body,
    },
    auth: false,
  });
}

export async function refreshSession(
  body: RefreshTokenRequest,
): Promise<AuthSessionResponse> {
  const session = await apiRequest<AuthSessionResponse>("/auth/refresh", {
    method: "POST",
    body,
    auth: false,
  });
  return persistSession(session);
}

/**
 * Restore tokens via refresh.
 * - none: no refresh token stored
 * - unauthorized: refresh rejected; tokens cleared
 * - unavailable: network/server issue; tokens kept so the user stays signed in
 */
export async function restoreSession(): Promise<RestoreSessionResult> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return { status: "none" };
  try {
    const session = await refreshSession({ refresh_token: refreshToken });
    if (!session.access_token) {
      await clearAuthTokens();
      return { status: "unauthorized" };
    }
    return { status: "ok", session };
  } catch (err) {
    if (isApiError(err) && (err.status === 400 || err.status === 401 || err.status === 403)) {
      await clearAuthTokens();
      return { status: "unauthorized" };
    }
    return { status: "unavailable" };
  }
}

/**
 * Confirm the stored access token with GET /auth/me (upserts Neon user).
 * - ok: backend accepted the session
 * - unauthorized: tokens cleared; caller should sign out locally
 * - unavailable: network/server issue; keep local session
 */
export async function hydrateSessionFromMe(): Promise<HydrateSessionResult> {
  try {
    const me = await getMe();
    return { status: "ok", user: me.user };
  } catch (err) {
    if (isApiError(err) && err.status === 401) {
      await clearAuthTokens();
      return { status: "unauthorized" };
    }
    return { status: "unavailable" };
  }
}

export async function logout(): Promise<MessageResponse> {
  try {
    return await apiRequest<MessageResponse>("/auth/logout", {
      method: "POST",
    });
  } finally {
    await clearAuthTokens();
  }
}

export async function forgotPassword(
  body: ForgotPasswordRequest,
): Promise<MessageResponse> {
  return apiRequest<MessageResponse>("/auth/forgot-password", {
    method: "POST",
    body,
    auth: false,
  });
}

export async function resetPassword(
  body: ResetPasswordRequest,
  accessToken?: string,
): Promise<MessageResponse> {
  return apiRequest<MessageResponse>("/auth/reset-password", {
    method: "POST",
    body,
    auth: accessToken == null,
    accessToken: accessToken ?? undefined,
  });
}

export async function getMe(): Promise<AuthMeResponse> {
  return apiRequest<AuthMeResponse>("/auth/me");
}

export function checkUsernameAvailable(
  username: string,
  signal?: AbortSignal,
): Promise<UsernameAvailableResponse> {
  const qs = `?username=${encodeURIComponent(username.trim())}`;
  return apiRequest<UsernameAvailableResponse>(`/auth/username-available${qs}`, {
    signal,
  });
}

export async function resetCloudData(): Promise<MessageResponse> {
  return apiRequest<MessageResponse>("/auth/reset-data", {
    method: "POST",
  });
}

export async function deleteAccount(): Promise<MessageResponse> {
  try {
    return await apiRequest<MessageResponse>("/auth/account", {
      method: "DELETE",
    });
  } finally {
    await clearAuthTokens();
  }
}
