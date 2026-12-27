export const AUTH_LIMITS = {
  MIN_USERNAME_LENGTH: 3,
  MIN_PASSWORD_LENGTH: 6,
  VERIFY_CODE_LENGTH: 6,
} as const;

export const USERNAME_REGEX = /^[a-z0-9._]+$/;
