"use client";

import Link from "next/link";
import { ErrorBanner } from "@/components/error-banner";
import { Board } from "@/features/board/board";
import { TodoForm } from "@/features/todos/todo-form";
import { Memo } from "@/features/week/memo";
import { ProgressCard } from "@/features/week/progress-card";
import { useWeek } from "@/features/week/use-week";
import { WeeklyGoals } from "@/features/week/weekly-goals";
import type { Week } from "@/lib/types";
import { formatWeek } from "@/lib/week";

export function Dashboard({ initial }: { initial: Week }) {
  const store = useWeek(initial);
  const { week } = store;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm text-stone-500">{formatWeek(week.weekStart)}</p>
        <h1 className="text-2xl font-semibold">이번 주</h1>
      </header>
      <ErrorBanner message={store.error} />
      <GettingStarted week={week} />
      <div className="grid gap-4 lg:grid-cols-3">
        <ProgressCard todos={week.todos} />
        <WeeklyGoals store={store} />
        <Memo store={store} />
      </div>
      <section className="space-y-4" aria-label="할 일 보드">
        <TodoForm goals={week.goals} submitLabel="할 일 추가" onSubmit={store.addTodo} />
        <Board store={store} />
      </section>
    </div>
  );
}

/** Shown until the user has a year goal, a weekly goal and a todo. */
function GettingStarted({ week }: { week: Week }) {
  const steps = [
    { done: week.yearGoals.length > 0, label: <Link className="underline" href="/goals">1년 목표 세우기</Link> },
    { done: week.goals.length > 0, label: "1년 목표에 맞춰 주간 목표 만들기" },
    { done: week.todos.length > 0, label: "주간 목표에 연결된 할 일 만들기" },
  ];
  if (steps.every((step) => step.done)) return null;
  return (
    <section className="rounded-2xl border border-teal-700/20 bg-teal-50 p-5" aria-label="시작하기">
      <h2 className="font-semibold">큰 목표부터 시작해 보세요</h2>
      <ol className="mt-3 flex flex-col gap-2 text-sm sm:flex-row sm:gap-6">
        {steps.map((step, i) => (
          <li key={i} className={step.done ? "text-stone-400 line-through" : ""}>
            {i + 1}. {step.label}
          </li>
        ))}
      </ol>
    </section>
  );
}
