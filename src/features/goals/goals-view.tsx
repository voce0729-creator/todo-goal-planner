"use client";

import Link from "next/link";
import { useState } from "react";
import { ErrorBanner } from "@/components/error-banner";
import { Form } from "@/components/form";
import { api } from "@/lib/api-client";
import type { CreateYearGoal } from "@/lib/schemas";
import type { YearGoal, YearGoalWithLinks } from "@/lib/types";
import { useSynced } from "@/lib/use-synced";
import { formatDate } from "@/lib/week";

type FormProps = {
  defaultYear: number;
  initial?: YearGoal;
  submitLabel: string;
  onSubmit: (input: CreateYearGoal) => Promise<boolean>;
  onCancel?: () => void;
};

function YearGoalForm({ defaultYear, initial, submitLabel, onSubmit, onCancel }: FormProps) {
  const [year, setYear] = useState(String(initial?.year ?? defaultYear));
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");

  return (
    <Form
      className="flex flex-col gap-2"
      onSubmit={async () => {
        const saved = await onSubmit({ year: Number(year), title, description });
        if (saved && !initial) {
          // Keeps anything typed while the request was running.
          setTitle((current) => (current === title ? "" : current));
          setDescription((current) => (current === description ? "" : current));
        }
      }}
    >
      <div className="flex gap-2">
        <input
          className="field w-24"
          type="number"
          aria-label="연도"
          required
          min={2000}
          max={2100}
          value={year}
          onChange={(event) => setYear(event.target.value)}
        />
        <input
          className="field flex-1"
          aria-label="1년 목표"
          placeholder="올해 이루고 싶은 목표"
          required
          maxLength={200}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>
      <textarea
        className="field min-h-20"
        aria-label="목표 설명"
        placeholder="왜 이 목표가 중요한가요?"
        maxLength={2000}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <div className="flex justify-end gap-2">
        {onCancel && (
          <button type="button" className="btn-text" onClick={onCancel}>
            취소
          </button>
        )}
        <button className="btn">{submitLabel}</button>
      </div>
    </Form>
  );
}

export function GoalsView({ initial, currentYear }: { initial: YearGoalWithLinks[]; currentYear: number }) {
  const { data: goals, error, save } = useSynced(initial, api.listYearGoals);
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">1년 목표</h1>
      <ErrorBanner message={error} />
      <section className="card" aria-label="새 1년 목표">
        <YearGoalForm
          defaultYear={currentYear}
          submitLabel="목표 추가"
          onSubmit={(input) => save(() => api.createYearGoal(input))}
        />
      </section>
      {goals.length === 0 && <p className="text-center text-sm text-stone-500">아직 1년 목표가 없어요.</p>}
      <ul className="space-y-4">
        {goals.map((goal) => (
          <li key={goal.id} className="card" aria-label={goal.title}>
            {editingId === goal.id ? (
              <YearGoalForm
                defaultYear={currentYear}
                initial={goal}
                submitLabel="저장"
                onSubmit={async (input) => {
                  const saved = await save(
                    () => api.updateYearGoal(goal.id, input),
                    (all) => all.map((item) => (item.id === goal.id ? { ...item, ...input } : item)),
                  );
                  if (saved) setEditingId(null);
                  return saved;
                }}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-stone-500">{goal.year}년</p>
                    <h2 className="font-semibold break-words">{goal.title}</h2>
                  </div>
                  <button
                    className="btn-text"
                    aria-label={`${goal.title} 수정`}
                    onClick={() => setEditingId(goal.id)}
                  >
                    수정
                  </button>
                  <button
                    className="btn-text"
                    aria-label={`${goal.title} 삭제`}
                    onClick={() => {
                      if (window.confirm("1년 목표를 삭제할까요? 연결된 주간 목표는 남습니다.")) {
                        void save(
                          () => api.deleteYearGoal(goal.id),
                          (all) => all.filter((item) => item.id !== goal.id),
                        );
                      }
                    }}
                  >
                    삭제
                  </button>
                </div>
                {goal.description && (
                  <p className="mt-2 text-sm break-words whitespace-pre-wrap text-stone-600">{goal.description}</p>
                )}
                {goal.weeklyGoals.length > 0 && (
                  <ul className="mt-4 space-y-1 border-t border-stone-100 pt-3 text-sm">
                    {goal.weeklyGoals.map((weeklyGoal) => (
                      <li key={weeklyGoal.id} className="flex gap-2">
                        <Link className="shrink-0 text-teal-800 underline" href={`/week/${weeklyGoal.weekStart}`}>
                          {formatDate(weeklyGoal.weekStart)} 주
                        </Link>
                        <span className="min-w-0 break-words">{weeklyGoal.title}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
