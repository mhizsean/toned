export type AuthUser = {
  id: string;
  email: string | null;
  username?: string | null;
};

export type AuthSessionResponse = {
  access_token: string | null;
  refresh_token: string | null;
  expires_in: number | null;
  token_type: string | null;
  user: AuthUser | null;
  message: string | null;
};

export type MessageResponse = {
  message: string;
};

export type SignUpRequest = {
  email: string;
  password: string;
  username: string;
};

export type SignInRequest = {
  email: string;
  password: string;
};

export type VerifyOtpRequest = {
  email: string;
  token: string;
  /** GoTrue type: signup | recovery | invite | magiclink | email_change */
  type?: string;
  username?: string;
};

export type ResendOtpRequest = {
  email: string;
  type?: string;
};

export type ForgotPasswordRequest = {
  email: string;
  redirect_to?: string | null;
};

export type ResetPasswordRequest = {
  password: string;
};

export type RefreshTokenRequest = {
  refresh_token: string;
};

export type AuthMeResponse = {
  user: {
    id: string;
    email: string | null;
    username?: string | null;
    created_at: string;
  };
};

export type UsernameAvailableResponse = {
  available: boolean;
  reason: string | null;
};
