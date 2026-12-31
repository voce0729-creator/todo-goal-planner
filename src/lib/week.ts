// The app runs on Korean time. Korea has no daylight saving time, so a fixed offset is exact.
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const DAY_LABELS = ["월", "화", "수", "목", "금", "토", "일"] as const;

function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** 1 = Monday ... 7 = Sunday */
function isoDay(date: Date): number {
  return date.getUTCDay() || 7;
}

export function addDays(date: string, days: number): string {
  return toDateString(new Date(Date.parse(date) + days * DAY_MS));
}

/** The Monday (YYYY-MM-DD) of the Korean calendar week that contains `now`. */
export function getWeekStart(now: Date): string {
  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  return addDays(toDateString(kst), 1 - isoDay(kst));
}

export function getKoreanYear(now: Date): number {
  return new Date(now.getTime() + KST_OFFSET_MS).getUTCFullYear();
}

export function isWeekStart(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && toDateString(date) === value && isoDay(date) === 1;
}

/** "2026-12-28" -> "12월 28일" */
export function formatDate(date: string): string {
  const [, month, day] = date.split("-");
  return `${Number(month)}월 ${Number(day)}일`;
}

export function formatWeek(weekStart: string): string {
  return `${weekStart.slice(0, 4)}년 ${formatDate(weekStart)} ~ ${formatDate(addDays(weekStart, 6))}`;
}
