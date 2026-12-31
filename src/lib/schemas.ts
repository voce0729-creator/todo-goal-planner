import { z } from "zod";
import { TODO_STATUSES } from "./types";
import { isWeekStart } from "./week";

const id = z.string().regex(/^[0-9a-f]{24}$/, "올바르지 않은 ID입니다.");
const title = z.string().trim().min(1, "제목을 입력해 주세요.").max(200, "제목은 200자까지 쓸 수 있습니다.");
const weekStart = z.string().refine(isWeekStart, "주 시작일은 월요일이어야 합니다.");
const notEmpty = (value: object) => Object.keys(value).length > 0;
const NOTHING_TO_CHANGE = "변경할 내용이 없습니다.";

export const idParams = z.object({ id });
export const weekParams = z.object({ weekStart });
export const weeklyGoalParams = z.object({ weekStart, goalId: id });

const yearGoalFields = z.strictObject({
  year: z.int().min(2000).max(2100),
  title,
  description: z.string().trim().max(2000, "설명은 2000자까지 쓸 수 있습니다."),
});
export const createYearGoalSchema = yearGoalFields;
export const updateYearGoalSchema = yearGoalFields.partial().refine(notEmpty, NOTHING_TO_CHANGE);

export const updateWeekSchema = z.strictObject({
  memo: z.string().max(5000, "메모는 5000자까지 쓸 수 있습니다."),
});

const weeklyGoalFields = z.strictObject({ title, yearGoalId: id.nullable() });
export const createWeeklyGoalSchema = weeklyGoalFields;
export const updateWeeklyGoalSchema = weeklyGoalFields.partial().refine(notEmpty, NOTHING_TO_CHANGE);

const todoFields = z.strictObject({
  title,
  plannedDay: z.int().min(1).max(7).nullable(),
  weeklyGoalId: id.nullable(),
});
export const createTodoSchema = todoFields.extend({ weekStart });
export const updateTodoSchema = todoFields
  .partial()
  .extend({
    /** Moves the todo to `index` in the `status` column. */
    move: z.strictObject({ status: z.enum(TODO_STATUSES), index: z.int().min(0) }).optional(),
  })
  .refine(notEmpty, NOTHING_TO_CHANGE);

export type CreateYearGoal = z.infer<typeof createYearGoalSchema>;
export type UpdateYearGoal = z.infer<typeof updateYearGoalSchema>;
export type CreateWeeklyGoal = z.infer<typeof createWeeklyGoalSchema>;
export type UpdateWeeklyGoal = z.infer<typeof updateWeeklyGoalSchema>;
export type CreateTodo = z.infer<typeof createTodoSchema>;
export type UpdateTodo = z.infer<typeof updateTodoSchema>;
