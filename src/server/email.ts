import { createTransport } from "nodemailer";

export async function sendPasswordResetEmail(to: string, url: string): Promise<void> {
  const { SMTP_URL, EMAIL_FROM, NODE_ENV } = process.env;
  if (!SMTP_URL || !EMAIL_FROM) {
    // The link grants access to the account, so it is only ever logged during development.
    if (NODE_ENV === "production") throw new Error("SMTP_URL과 EMAIL_FROM 환경 변수가 필요합니다.");
    console.info(`[비밀번호 재설정] ${to}: ${url}`);
    return;
  }
  await createTransport(SMTP_URL).sendMail({
    from: EMAIL_FROM,
    to,
    subject: "비밀번호 재설정",
    text: `아래 링크에서 새 비밀번호를 설정해 주세요. 링크는 1시간 동안 유효합니다.\n\n${url}\n\n요청하지 않으셨다면 이 메일을 무시해 주세요.`,
  });
}
