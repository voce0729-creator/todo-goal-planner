"use client";

import Link from "next/link";
import { ErrorBanner } from "@/components/error-banner";
import { TodoCard } from "@/features/todos/todo-card";
import { TodoForm } from "@/features/todos/todo-form";
import type { Week } from "@/lib/types";
import { addDays, DAY_LABELS, formatDate, formatWeek } from "@/lib/week";
import { Memo } from "./memo";
import { ProgressCard } from "./progress-card";
import { useWeek } from "./use-week";
import { WeeklyGoals } from "./weekly-goals";

export function WeekView({ initial }: { initial: Week }) {
  const store = useWeek(initial);
  const { week } = store;
  const days = [
    { day: null, name: "요일 미지정", date: "" },
    ...DAY_LABELS.map((label, i) => ({
      day: i + 1,
      name: `${label}요일`,
      date: formatDate(addDays(week.weekStart, i)),
    })),
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-stone-500">{formatWeek(week.weekStart)}</p>
          <h1 className="text-2xl font-semibold">주간 계획</h1>
        </div>
        <nav className="flex gap-2 text-sm" aria-label="주 이동">
          <Link className="btn-text" href={`/week/${addDays(week.weekStart, -7)}`}>
            ← 이전 주
          </Link>
          <Link className="btn-text" href={`/week/${addDays(week.weekStart, 7)}`}>
            다음 주 →
          </Link>
        </nav>
      </header>
      <ErrorBanner message={store.error} />
      <div className="grid gap-4 lg:grid-cols-3">
        <ProgressCard todos={week.todos} />
        <WeeklyGoals store={store} />
        <Memo store={store} />
      </div>
      <TodoForm goals={week.goals} submitLabel="할 일 추가" onSubmit={store.addTodo} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {days.map(({ day, name, date }) => (
          <section key={name} aria-label={name} className="min-h-32 rounded-2xl bg-stone-200/60 p-3">
            <h2 className="mb-3 flex items-baseline justify-between px-1 text-sm font-semibold">
              {name}
              <span className="text-xs font-normal text-stone-500">{date}</span>
            </h2>
            <ul className="space-y-2">
              {week.todos
                .filter((todo) => todo.plannedDay === day)
                .map((todo) => (
                  <li key={todo.id}>
                    <TodoCard todo={todo} store={store} />
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
