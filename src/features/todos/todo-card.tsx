"use client";

import { type ReactNode, useState } from "react";
import type { WeekStore } from "@/features/week/use-week";
import type { Todo } from "@/lib/types";
import { DaySelect, TodoForm } from "./todo-form";

/** `handle` is the drag handle on the board. */
export function TodoCard({ todo, store, handle }: { todo: Todo; store: WeekStore; handle?: ReactNode }) {
  const { goals, yearGoals } = store.week;
  const [editing, setEditing] = useState(false);
  const goal = goals.find((candidate) => candidate.id === todo.weeklyGoalId);
  const yearGoal = yearGoals.find((candidate) => candidate.id === goal?.yearGoalId);

  if (editing) {
    return (
      // Keeps text selection in the form from starting a drag.
      <div
        className="rounded-xl border border-teal-700/40 bg-white p-3"
        onMouseDown={(event) => event.stopPropagation()}
        onTouchStart={(event) => event.stopPropagation()}
      >
        <TodoForm
          goals={goals}
          initial={todo}
          submitLabel="저장"
          onSubmit={async (input) => {
            const saved = await store.updateTodo(todo.id, input);
            if (saved) setEditing(false);
            return saved;
          }}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  return (
    <article className="rounded-xl border border-stone-200 bg-white p-3" aria-label={todo.title}>
      <div className="flex items-start gap-1.5">
        {handle}
        <p
          className={`min-w-0 flex-1 text-sm break-words ${todo.status === "done" ? "text-stone-400 line-through" : ""}`}
        >
          {todo.title}
        </p>
      </div>
      <p className="mt-1.5 text-xs break-words text-stone-500">
        {goal ? (
          <>
            {goal.title}
            {yearGoal && ` → ${yearGoal.title}`}
          </>
        ) : (
          "미연결"
        )}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        <DaySelect
          className="rounded border border-stone-200 bg-white px-1 py-0.5 text-xs text-stone-600"
          label={`${todo.title} 요일`}
          value={todo.plannedDay}
          onChange={(plannedDay) => void store.updateTodo(todo.id, { plannedDay })}
        />
        <button className="btn-text ml-auto" aria-label={`${todo.title} 수정`} onClick={() => setEditing(true)}>
          수정
        </button>
        <button
          className="btn-text"
          aria-label={`${todo.title} 삭제`}
          onClick={() => {
            if (window.confirm("할 일을 삭제할까요?")) void store.deleteTodo(todo.id);
          }}
        >
          삭제
        </button>
      </div>
    </article>
  );
}
