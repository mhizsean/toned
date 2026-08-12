export const AUTH_ROUTES = {
  signup: "/auth/signup",
  login: "/auth/login",
  forgotPassword: "/auth/forgot-password",
  resetVerify: "/auth/reset-verify",
  newPassword: "/auth/new-password",
  changePassword: "/auth/change-password",
  verify: "/auth/verify",
  getToKnowYou: "/auth/get-to-know-you",
  moreAboutYou: "/auth/more-about-you",
} as const;

export type AuthRoute = (typeof AUTH_ROUTES)[keyof typeof AUTH_ROUTES];

export const PROFILE_ROUTES = {
  profile: "/profile",
  edit: "/profile/edit",
} as const;
