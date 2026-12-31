export const TODO_STATUSES = ["todo", "doing", "done"] as const;
export type TodoStatus = (typeof TODO_STATUSES)[number];

export const MAX_WEEKLY_GOALS = 5;

export type YearGoal = {
  id: string;
  year: number;
  title: string;
  description: string;
};

export type LinkedWeeklyGoal = { id: string; title: string; weekStart: string };
export type YearGoalWithLinks = YearGoal & { weeklyGoals: LinkedWeeklyGoal[] };

export type WeeklyGoal = {
  id: string;
  title: string;
  yearGoalId: string | null;
};

export type Todo = {
  id: string;
  title: string;
  status: TodoStatus;
  /** 1 = Monday ... 7 = Sunday, null = not placed on a day */
  plannedDay: number | null;
  weeklyGoalId: string | null;
};

export type Week = {
  weekStart: string;
  memo: string;
  goals: WeeklyGoal[];
  /** Ordered by position within each status. */
  todos: Todo[];
  yearGoals: YearGoal[];
};
