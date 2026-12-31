import { APP_URL, MAIL_PORT } from "./config";
import { expect, PASSWORD, test } from "./fixtures";

test("비로그인 사용자는 로그인 화면으로 이동한다", async ({ page }) => {
  for (const path of ["/", "/week/2026-12-28", "/goals"]) {
    await page.goto(path);
    await expect(page).toHaveURL("/login");
  }
});

test("새로고침해도 로그인이 유지되고 로그아웃할 수 있다", async ({ page, email }) => {
  await page.reload();
  await expect(page.getByRole("heading", { name: "이번 주" })).toBeVisible();
  await page.getByRole("button", { name: "로그아웃" }).click();
  await expect(page).toHaveURL("/login");
  await page.goto("/");
  await expect(page).toHaveURL("/login");

  await page.getByLabel("이메일").fill(email);
  await page.getByLabel("비밀번호").fill(PASSWORD);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page.getByRole("heading", { name: "이번 주" })).toBeVisible();
});

test("비밀번호를 재설정하면 새 비밀번호로만 로그인된다", async ({ page, email, request }) => {
  await page.getByRole("button", { name: "로그아웃" }).click();
  await page.getByRole("link", { name: "비밀번호 찾기" }).click();
  await expect(page).toHaveURL("/reset-password");
  await page.getByLabel("이메일").fill(email);
  await page.getByRole("button", { name: "재설정 링크 받기" }).click();
  await expect(page.getByRole("status")).toBeVisible();

  let link = "";
  await expect(async () => {
    const mails = (await (await request.get(`http://127.0.0.1:${MAIL_PORT}`)).json()) as string[];
    const mail = mails.find((candidate) => candidate.includes(email))!;
    const body = mail.slice(mail.indexOf("\r\n\r\n"));
    const text = /Content-Transfer-Encoding: base64/i.test(mail)
      ? Buffer.from(body, "base64").toString("utf8")
      : body.replace(/=\r\n/g, "").replace(/=3D/g, "=");
    link = /http:\/\/\S+/.exec(text)![0];
  }).toPass();

  const newPassword = "password-2";
  await page.goto(link);
  await page.getByLabel("새 비밀번호").fill(newPassword);
  await page.getByRole("button", { name: "비밀번호 변경" }).click();
  await expect(page).toHaveURL("/login");

  await page.getByLabel("이메일").fill(email);
  await page.getByLabel("비밀번호").fill(PASSWORD);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page.getByText("이메일 또는 비밀번호가 올바르지 않습니다.")).toBeVisible();
  await page.getByLabel("비밀번호").fill(newPassword);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page.getByRole("heading", { name: "이번 주" })).toBeVisible();
});

test("JavaScript가 준비되기 전에는 비밀번호가 주소로 전송되지 않는다", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto("/login");
  await page.getByLabel("이메일").fill("a@example.com");
  await page.getByLabel("비밀번호").fill(PASSWORD);
  await expect(page.getByRole("button", { name: "로그인" })).toBeDisabled();
  await page.getByLabel("비밀번호").press("Enter");
  await expect(page).toHaveURL("/login");
  await page.close();
});

test("GitHub 로그인은 GitHub 인증 화면으로 이동한다", async ({ page }) => {
  await page.route("https://github.com/**", (route) => route.fulfill({ body: "github" }));
  for (const path of ["/login", "/signup"]) {
    await page.goto(path);
    await page.getByRole("button", { name: "GitHub로 계속하기" }).click();
    await page.waitForURL("https://github.com/login/oauth/authorize**");
    const params = new URL(page.url()).searchParams;
    expect(params.get("client_id")).toBe("e2e-client");
    expect(params.get("redirect_uri")).toBe(`${APP_URL}/api/auth/callback/github`);
  }
});

test("GitHub 로그인이 실패하면 로그인 화면에서 이유를 알려 준다", async ({ page }) => {
  await page.goto("/login?error=account_not_linked");
  await expect(page.getByText("이미 이메일로 가입된 계정입니다.")).toBeVisible();
});
