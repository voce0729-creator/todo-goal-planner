import { addTodo, addWeeklyGoal, addYearGoal, card, column, dragTo, expect, progress, test } from "./fixtures";

test.beforeEach(({ email }) => void email);

test("새 사용자가 목표부터 완료까지 진행하면 100%가 된다", async ({ page }) => {
  await page.getByRole("link", { name: "1년 목표 세우기" }).click();
  await expect(page).toHaveURL("/goals");
  await addYearGoal(page, "취업하기", "개발자로 일하고 싶다");
  await page.getByRole("link", { name: "대시보드" }).click();
  await addWeeklyGoal(page, "이력서 완성", "취업하기");

  const goalSelect = page.getByLabel("연결할 주간 목표");
  await goalSelect.selectOption({ label: "이력서 완성" });
  await addTodo(page, "경력 정리");
  await expect(card(page, "경력 정리")).toContainText("이력서 완성 → 취업하기");
  await expect(page.getByRole("region", { name: "시작하기" })).toBeHidden();
  await expect(progress(page)).toHaveText("0%");

  await dragTo(page, "경력 정리", "완료");
  await expect(progress(page)).toHaveText("100%");
  await page.reload();
  await expect(progress(page)).toHaveText("100%");

  await page.getByRole("link", { name: "1년 목표", exact: true }).click();
  await expect(page.getByRole("listitem", { name: "취업하기" })).toContainText("이력서 완성");
});

test("할 일을 만들고 수정하고 삭제한 결과가 유지된다", async ({ page }) => {
  await addTodo(page, "초안");
  await page.getByRole("button", { name: "초안 수정" }).click();
  const form = column(page, "할 일");
  await form.getByRole("textbox", { name: "할 일" }).fill("최종본");
  await form.getByRole("button", { name: "저장" }).click();
  await expect(card(page, "최종본")).toBeVisible();
  await page.reload();
  await expect(card(page, "최종본")).toBeVisible();
  await expect(card(page, "초안")).toHaveCount(0);

  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "최종본 삭제" }).click();
  await expect(card(page, "최종본")).toHaveCount(0);
  await page.reload();
  await expect(progress(page)).toBeVisible();
  await expect(card(page, "최종본")).toHaveCount(0);
});

test("1년 목표를 만들고 수정하고 삭제한 결과가 유지된다", async ({ page }) => {
  await addYearGoal(page, "취업하기", "이유");
  await page.getByRole("button", { name: "취업하기 수정" }).click();
  const item = page.getByRole("listitem", { name: "취업하기" });
  await item.getByLabel("목표 설명").fill("새 이유");
  await item.getByLabel("1년 목표", { exact: true }).fill("이직하기");
  await item.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("heading", { name: "이직하기" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("listitem", { name: "이직하기" })).toContainText("새 이유");

  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "이직하기 삭제" }).click();
  await expect(page.getByText("아직 1년 목표가 없어요.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("아직 1년 목표가 없어요.")).toBeVisible();
});

test("마우스로 옮긴 상태가 유지되고 진행률이 바로 바뀐다", async ({ page }) => {
  await addTodo(page, "하나");
  await addTodo(page, "둘");
  await dragTo(page, "하나", "진행 중");
  await expect(column(page, "진행 중").getByRole("article", { name: "하나" })).toBeVisible();
  await expect(progress(page)).toHaveText("0%");
  await dragTo(page, "둘", "완료");
  await expect(progress(page)).toHaveText("50%");
  await page.reload();
  await expect(column(page, "진행 중").getByRole("article", { name: "하나" })).toBeVisible();
  await expect(column(page, "완료").getByRole("article", { name: "둘" })).toBeVisible();
});

test("키보드로 카드를 옮긴 상태가 유지된다", async ({ page }) => {
  await addTodo(page, "하나");
  await addTodo(page, "둘");
  const live = page.locator("[aria-live]");
  await page.getByRole("button", { name: "하나 이동" }).focus();
  await page.keyboard.press("Space");
  await expect(live.filter({ hasText: "할 일 칸" })).toHaveCount(1);
  // dnd-kit starts listening for arrow keys in a setTimeout after pick-up. This later timer fires after it.
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 0)));
  await page.keyboard.press("ArrowRight");
  await expect(live.filter({ hasText: "진행 중 칸" })).toHaveCount(1);
  await page.keyboard.press("ArrowRight");
  await expect(live.filter({ hasText: "완료 칸" })).toHaveCount(1);
  await page.keyboard.press("Space");
  await expect(column(page, "완료").getByRole("article", { name: "하나" })).toBeVisible();
  await expect(progress(page)).toHaveText("50%");
  await page.reload();
  await expect(column(page, "완료").getByRole("article", { name: "하나" })).toBeVisible();
});

test("이동 저장에 실패하면 카드가 원래 칸으로 돌아가고 오류가 보인다", async ({ page }) => {
  await addTodo(page, "하나");
  for (const respond of ["offline", "abort", "error"] as const) {
    // "offline" also fails the reload that follows a failed save.
    const url = respond === "offline" ? "**/api/**" : "**/api/todos/*";
    await page.route(url, (route) =>
      respond !== "error" ? route.abort() : route.fulfill({ status: 500, json: { error: { message: "서버 오류" } } }),
    );
    await dragTo(page, "하나", "완료");
    await expect(page.getByText(respond !== "error" ? "서버에 연결하지 못했습니다" : "서버 오류")).toBeVisible();
    await expect(column(page, "할 일").getByRole("article", { name: "하나" })).toBeVisible();
    await expect(progress(page)).toHaveText("0%");
    await page.unroute(url);
  }
});

test("요일을 바꾸면 해당 요일 칸에 표시되고 메모는 주별로 저장된다", async ({ page }) => {
  await page.getByRole("link", { name: "주간 계획" }).click();
  await expect(page.getByRole("heading", { name: "주간 계획" })).toBeVisible();
  await addTodo(page, "면접 준비");
  const inDay = (day: string) =>
    page.getByRole("region", { name: day, exact: true }).getByRole("article", { name: "면접 준비" });
  await expect(inDay("요일 미지정")).toBeVisible();
  await page.getByLabel("면접 준비 요일").selectOption({ label: "수요일" });
  await expect(inDay("수요일")).toBeVisible();

  const memo = page.getByLabel("주간 메모");
  await memo.fill("이번 주 메모");
  await page.getByRole("button", { name: "메모 저장" }).click();
  await expect(page.getByRole("button", { name: "메모 저장" })).toBeDisabled();
  await page.reload();
  await expect(inDay("수요일")).toBeVisible();
  await expect(memo).toHaveValue("이번 주 메모");

  await page.getByRole("link", { name: "다음 주" }).click();
  await expect(memo).toHaveValue("");
  await expect(page.getByRole("article")).toHaveCount(0);
  await page.getByRole("link", { name: "이전 주" }).click();
  await expect(memo).toHaveValue("이번 주 메모");
});

test("주간 목표가 5개면 추가 입력이 사라진다", async ({ page }) => {
  const section = page.getByRole("region", { name: "주간 목표" });
  for (let i = 1; i <= 5; i++) {
    await section.getByLabel("주간 목표", { exact: true }).fill(`목표 ${i}`);
    await section.getByRole("button", { name: "추가" }).click();
    await expect(section.getByText(`목표 ${i}`, { exact: true })).toBeVisible();
  }
  await expect(section.getByRole("button", { name: "추가" })).toHaveCount(0);
});

test("보드의 수정 폼에서 스페이스와 Enter를 그대로 쓸 수 있다", async ({ page }) => {
  await addTodo(page, "초안");
  await page.getByRole("button", { name: "초안 수정" }).click();
  const input = column(page, "할 일").getByRole("textbox", { name: "할 일" });
  await input.press("End");
  await page.keyboard.type(" 다시 쓰기");
  await expect(input).toHaveValue("초안 다시 쓰기");
  await page.keyboard.press("Enter");
  await expect(card(page, "초안 다시 쓰기")).toBeVisible();
});

test("저장이 느려도 중복 저장되지 않고 그동안 쓴 내용이 남는다", async ({ page }) => {
  await page.route("**/api/todos", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    await route.continue();
  });
  const input = page.getByRole("textbox", { name: "할 일", exact: true });
  await input.fill("하나");
  await input.press("Enter");
  await input.press("Enter");
  await input.fill("둘");
  await expect(card(page, "하나")).toBeVisible();
  await expect(input).toHaveValue("둘");
  await page.reload();
  await expect(card(page, "하나")).toHaveCount(1);

  await page.route("**/api/weeks/*", async (route) => {
    if (route.request().method() === "PATCH") await new Promise((resolve) => setTimeout(resolve, 400));
    await route.continue();
  });
  const memo = page.getByLabel("주간 메모");
  await memo.fill("먼저");
  const saved = page.waitForResponse((response) => response.request().method() === "PATCH");
  await page.getByRole("button", { name: "메모 저장" }).click();
  await memo.fill("먼저 쓰고 더");
  await saved;
  await page.waitForResponse((response) => response.url().includes("/api/weeks/"));
  await expect(memo).toHaveValue("먼저 쓰고 더");
  await expect(page.getByRole("button", { name: "메모 저장" })).toBeEnabled();
});

test("선택해 둔 주간 목표를 삭제해도 할 일을 추가할 수 있다", async ({ page }) => {
  const section = page.getByRole("region", { name: "주간 목표" });
  await section.getByLabel("주간 목표", { exact: true }).fill("지울 목표");
  await section.getByRole("button", { name: "추가" }).click();
  await page.getByLabel("연결할 주간 목표").selectOption({ label: "지울 목표" });
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "지울 목표 주간 목표 삭제" }).click();
  await expect(section.getByText("지울 목표", { exact: true })).toHaveCount(0);
  await addTodo(page, "하나");
  await expect(card(page, "하나")).toContainText("미연결");
});
