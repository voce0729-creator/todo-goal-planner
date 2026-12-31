const REQUIRED = ["MONGODB_URI", "BETTER_AUTH_SECRET", "BETTER_AUTH_URL", "SMTP_URL", "EMAIL_FROM"];

/** Fails at server start instead of, for example, silently never sending password reset mail. */
export function register() {
  if (process.env.NODE_ENV !== "production") return;
  const missing = REQUIRED.filter((name) => !process.env[name]);
  if (missing.length > 0) throw new Error(`환경 변수가 필요합니다: ${missing.join(", ")}`);
}
