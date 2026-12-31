import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "이메일 또는 비밀번호가 올바르지 않습니다.",
  USER_ALREADY_EXISTS: "이미 가입된 이메일입니다.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "이미 가입된 이메일입니다.",
  INVALID_EMAIL: "이메일 형식이 올바르지 않습니다.",
  PASSWORD_TOO_SHORT: "비밀번호는 8자 이상이어야 합니다.",
  PASSWORD_TOO_LONG: "비밀번호가 너무 깁니다.",
  INVALID_TOKEN: "링크가 만료되었거나 이미 사용되었습니다. 다시 요청해 주세요.",
};

export function authErrorMessage(error: { code?: string; status: number }): string {
  if (error.status === 429) return "시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.";
  return MESSAGES[error.code ?? ""] ?? "요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.";
}
