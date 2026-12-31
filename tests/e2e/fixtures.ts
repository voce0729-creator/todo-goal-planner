import { randomInt, randomUUID } from "node:crypto";
import { expect, type Page, test as base } from "@playwright/test";

export const PASSWORD = "password-1";

export const test = base.extend<{ email: string }>({
  // Login attempts are rate limited per address, so every test comes from its own one.
  extraHTTPHeaders: async ({}, provide) => {
    await provide({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });
  },
  /** Signs up a new user, leaving the page on the dashboard. */
  email: async ({ page }, provide) => {
    const email = `${randomUUID()}@example.com`;
    await page.goto("/signup");
    await page.getByLabel("이름").fill("테스트");
    await page.getByLabel("이메일").fill(email);
    await page.getByLabel("새 비밀번호").fill(PASSWORD);
    await page.getByRole("button", { name: "가입하기" }).click();
    await expect(page.getByRole("heading", { name: "이번 주" })).toBeVisible();
    await provide(email);
  },
});

export { expect };

export const column = (page: Page, name: "할 일" | "진행 중" | "완료") =>
  page.getByRole("region", { name, exact: true });
export const card = (page: Page, title: string) => page.getByRole("article", { name: title, exact: true });
export const progress = (page: Page) => page.getByTestId("progress");

export async function addTodo(page: Page, title: string) {
  await page.getByRole("textbox", { name: "할 일", exact: true }).fill(title);
  await page.getByRole("button", { name: "할 일 추가" }).click();
  await expect(card(page, title)).toBeVisible();
}

export async function addYearGoal(page: Page, title: string, description = "") {
  await page.goto("/goals");
  const form = page.getByRole("region", { name: "새 1년 목표" });
  await form.getByLabel("1년 목표", { exact: true }).fill(title);
  await form.getByLabel("목표 설명").fill(description);
  await form.getByRole("button", { name: "목표 추가" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
}

export async function addWeeklyGoal(page: Page, title: string, yearGoal: string) {
  const section = page.getByRole("region", { name: "주간 목표" });
  await section.getByLabel("주간 목표", { exact: true }).fill(title);
  const option = section.getByRole("option", { name: yearGoal });
  await section.getByLabel("연결할 1년 목표").selectOption(await option.getAttribute("value"));
  await section.getByRole("button", { name: "추가" }).click();
  await expect(section.getByText(title, { exact: true })).toBeVisible();
}

export async function dragTo(page: Page, title: string, target: "할 일" | "진행 중" | "완료") {
  await column(page, target).scrollIntoViewIfNeeded();
  const from = (await card(page, title).boundingBox())!;
  const to = (await column(page, target).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + 12);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height - 12, { steps: 12 });
  await page.mouse.up();
}
