"use client";

import { useState } from "react";
import { Form } from "@/components/form";
import type { TodoInput } from "@/features/week/use-week";
import type { Todo, WeeklyGoal } from "@/lib/types";
import { DAY_LABELS } from "@/lib/week";

type Props = {
  goals: WeeklyGoal[];
  initial?: Todo;
  submitLabel: string;
  onSubmit: (input: TodoInput) => Promise<boolean>;
  onCancel?: () => void;
};

export function TodoForm({ goals, initial, submitLabel, onSubmit, onCancel }: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [selectedGoalId, setSelectedGoalId] = useState(initial?.weeklyGoalId ?? "");
  const [plannedDay, setPlannedDay] = useState(initial?.plannedDay ?? 0);

  // The selected goal may have been deleted since.
  const weeklyGoalId = goals.some((goal) => goal.id === selectedGoalId) ? selectedGoalId : "";

  return (
    <Form
      className={`flex flex-col gap-2 ${initial ? "" : "sm:flex-row"}`}
      onSubmit={async () => {
        const saved = await onSubmit({
          title,
          weeklyGoalId: weeklyGoalId || null,
          plannedDay: plannedDay || null,
        });
        // Keeps anything typed while the request was running.
        if (saved && !initial) setTitle((current) => (current === title ? "" : current));
      }}
    >
      <input
        className="field sm:flex-1"
        aria-label="할 일"
        placeholder="할 일"
        required
        maxLength={200}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <select
        className={`field ${initial ? "" : "sm:w-48"}`}
        aria-label="연결할 주간 목표"
        value={weeklyGoalId}
        onChange={(event) => setSelectedGoalId(event.target.value)}
      >
        <option value="">주간 목표 미연결</option>
        {goals.map((goal) => (
          <option key={goal.id} value={goal.id}>
            {goal.title}
          </option>
        ))}
      </select>
      <DaySelect
        className={`field ${initial ? "" : "sm:w-28"}`}
        label="요일"
        value={plannedDay || null}
        onChange={(day) => setPlannedDay(day ?? 0)}
      />
      <div className="flex gap-2">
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

type DaySelectProps = {
  label: string;
  value: number | null;
  onChange: (day: number | null) => void;
  className?: string;
};

export function DaySelect({ label, value, onChange, className }: DaySelectProps) {
  return (
    <select
      className={className}
      aria-label={label}
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}
    >
      <option value="">미지정</option>
      {DAY_LABELS.map((day, i) => (
        <option key={day} value={i + 1}>
          {day}요일
        </option>
      ))}
    </select>
  );
}
