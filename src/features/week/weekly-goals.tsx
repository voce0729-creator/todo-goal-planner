"use client";

import { useState } from "react";
import { Form } from "@/components/form";
import type { CreateWeeklyGoal } from "@/lib/schemas";
import { MAX_WEEKLY_GOALS, type WeeklyGoal, type YearGoal } from "@/lib/types";
import type { WeekStore } from "./use-week";

type FormProps = {
  yearGoals: YearGoal[];
  initial?: WeeklyGoal;
  submitLabel: string;
  onSubmit: (input: CreateWeeklyGoal) => Promise<boolean>;
  onCancel?: () => void;
};

function WeeklyGoalForm({ yearGoals, initial, submitLabel, onSubmit, onCancel }: FormProps) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [yearGoalId, setYearGoalId] = useState(initial?.yearGoalId ?? "");

  return (
    <Form
      className="flex flex-col gap-2"
      onSubmit={async () => {
        const saved = await onSubmit({ title, yearGoalId: yearGoalId || null });
        // Keeps anything typed while the request was running.
        if (saved && !initial) setTitle((current) => (current === title ? "" : current));
      }}
    >
      <input
        className="field"
        aria-label="주간 목표"
        placeholder="이번 주에 이룰 목표"
        required
        maxLength={200}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <div className="flex gap-2">
        <select
          className="field min-w-0"
          aria-label="연결할 1년 목표"
          value={yearGoalId}
          onChange={(event) => setYearGoalId(event.target.value)}
        >
          <option value="">1년 목표 미연결</option>
          {yearGoals.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.year} · {goal.title}
            </option>
          ))}
        </select>
        <button className="btn">{submitLabel}</button>
        {onCancel && (
          <button type="button" className="btn-text" onClick={onCancel}>
            취소
          </button>
        )}
      </div>
    </Form>
  );
}

export function WeeklyGoals({ store }: { store: WeekStore }) {
  const { goals, yearGoals } = store.week;
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <section className="card space-y-4" aria-labelledby="weekly-goals-title">
      <div className="flex items-baseline justify-between">
        <h2 id="weekly-goals-title" className="font-semibold">
          주간 목표
        </h2>
        <span className="text-xs text-stone-500">
          {goals.length}/{MAX_WEEKLY_GOALS} · 3~5개를 권장해요
        </span>
      </div>
      {goals.length > 0 && (
        <ul className="space-y-3">
          {goals.map((goal) => {
            const yearGoal = yearGoals.find((candidate) => candidate.id === goal.yearGoalId);
            return (
              <li key={goal.id}>
                {editingId === goal.id ? (
                  <WeeklyGoalForm
                    yearGoals={yearGoals}
                    initial={goal}
                    submitLabel="저장"
                    onSubmit={async (input) => {
                      const saved = await store.updateGoal(goal.id, input);
                      if (saved) setEditingId(null);
                      return saved;
                    }}
                    onCancel={() => setEditingId(null)}
                  />
                ) : (
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium break-words">{goal.title}</p>
                      <p className="mt-0.5 text-xs break-words text-stone-500">
                        {yearGoal ? `→ ${yearGoal.title}` : "1년 목표 미연결"}
                      </p>
                    </div>
                    <button
                      className="btn-text"
                      aria-label={`${goal.title} 주간 목표 수정`}
                      onClick={() => setEditingId(goal.id)}
                    >
                      수정
                    </button>
                    <button
                      className="btn-text"
                      aria-label={`${goal.title} 주간 목표 삭제`}
                      onClick={() => {
                        if (window.confirm("주간 목표를 삭제할까요? 연결된 할 일은 남습니다.")) {
                          void store.deleteGoal(goal.id);
                        }
                      }}
                    >
                      삭제
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {goals.length < MAX_WEEKLY_GOALS && (
        <WeeklyGoalForm yearGoals={yearGoals} submitLabel="추가" onSubmit={store.addGoal} />
      )}
    </section>
  );
}
