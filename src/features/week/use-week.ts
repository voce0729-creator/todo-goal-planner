"use client";

import { useCallback } from "react";
import { api } from "@/lib/api-client";
import { moveTodo } from "@/lib/board";
import type { CreateTodo, CreateWeeklyGoal, UpdateTodo, UpdateWeeklyGoal } from "@/lib/schemas";
import type { TodoStatus, Week } from "@/lib/types";
import { useSynced } from "@/lib/use-synced";

export type TodoInput = Omit<CreateTodo, "weekStart">;

export function useWeek(initial: Week) {
  const { weekStart } = initial;
  const load = useCallback(() => api.getWeek(weekStart), [weekStart]);
  const { data: week, error, save } = useSynced(initial, load);

  return {
    week,
    error,
    saveMemo: (memo: string) => save(() => api.saveMemo(weekStart, memo), (w) => ({ ...w, memo })),
    addGoal: (input: CreateWeeklyGoal) => save(() => api.addWeeklyGoal(weekStart, input)),
    updateGoal: (id: string, input: UpdateWeeklyGoal) =>
      save(
        () => api.updateWeeklyGoal(weekStart, id, input),
        (w) => ({ ...w, goals: w.goals.map((goal) => (goal.id === id ? { ...goal, ...input } : goal)) }),
      ),
    deleteGoal: (id: string) =>
      save(
        () => api.deleteWeeklyGoal(weekStart, id),
        (w) => ({
          ...w,
          goals: w.goals.filter((goal) => goal.id !== id),
          todos: w.todos.map((todo) => (todo.weeklyGoalId === id ? { ...todo, weeklyGoalId: null } : todo)),
        }),
      ),
    addTodo: (input: TodoInput) => save(() => api.createTodo({ ...input, weekStart })),
    updateTodo: (id: string, input: Omit<UpdateTodo, "move">) =>
      save(
        () => api.updateTodo(id, input),
        (w) => ({ ...w, todos: w.todos.map((todo) => (todo.id === id ? { ...todo, ...input } : todo)) }),
      ),
    moveTodo: (id: string, status: TodoStatus, index: number) =>
      save(
        () => api.updateTodo(id, { move: { status, index } }),
        (w) => ({ ...w, todos: moveTodo(w.todos, id, status, index) }),
      ),
    deleteTodo: (id: string) =>
      save(
        () => api.deleteTodo(id),
        (w) => ({ ...w, todos: w.todos.filter((todo) => todo.id !== id) }),
      ),
  };
}

export type WeekStore = ReturnType<typeof useWeek>;
