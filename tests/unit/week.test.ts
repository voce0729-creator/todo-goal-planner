import { describe, expect, it } from "vitest";
import { addDays, formatWeek, getKoreanYear, getWeekStart, isWeekStart } from "@/lib/week";

describe("getWeekStart", () => {
  it.each([
    ["일요일 23:59 KST는 지난 월요일 주", "2026-12-27T23:59:59+09:00", "2026-12-21"],
    ["월요일 00:00 KST는 새 주", "2026-12-28T00:00:00+09:00", "2026-12-28"],
    ["UTC로는 일요일인 KST 월요일 아침", "2026-12-27T20:00:00Z", "2026-12-28"],
    ["1월 1일은 지난해 월요일 주", "2027-01-01T12:00:00+09:00", "2026-12-28"],
    ["1월 1일이 월요일", "2029-01-01T00:00:00+09:00", "2029-01-01"],
  ])("%s", (_, now, expected) => {
    expect(getWeekStart(new Date(now))).toBe(expected);
  });
});

it("한국 시간 기준 연도를 구한다", () => {
  expect(getKoreanYear(new Date("2026-12-31T15:00:00Z"))).toBe(2027);
  expect(getKoreanYear(new Date("2026-12-31T14:59:59Z"))).toBe(2026);
});

it("월을 넘겨 날짜를 더하고 뺀다", () => {
  expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
  expect(addDays("2027-01-04", -7)).toBe("2026-12-28");
});

it("실제 월요일만 주 시작일로 인정한다", () => {
  expect(isWeekStart("2026-12-28")).toBe(true);
  for (const value of ["2026-12-29", "2026-02-30", "2026-13-01", "abc", "2026-12-28T00:00:00Z"]) {
    expect(isWeekStart(value), value).toBe(false);
  }
});

it("주 범위를 표시한다", () => {
  expect(formatWeek("2026-12-28")).toBe("2026년 12월 28일 ~ 1월 3일");
});
