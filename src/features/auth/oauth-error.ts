/** For the ?error=... code that a failed GitHub sign-in returns to the login page. */
export function oauthErrorMessage(code: string): string {
  if (code === "account_not_linked") {
    return "이미 이메일로 가입된 계정입니다. 이메일과 비밀번호로 로그인해 주세요.";
  }
  if (code === "access_denied") return "GitHub 로그인을 취소했습니다.";
  return "GitHub로 로그인하지 못했습니다. 다시 시도해 주세요.";
}
