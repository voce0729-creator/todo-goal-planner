"use client";

import { useState } from "react";
import { Form } from "@/components/form";
import type { WeekStore } from "./use-week";

export function Memo({ store }: { store: WeekStore }) {
  const saved = store.week.memo;
  // null = no unsaved edits
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <Form
      className="card flex flex-col gap-3"
      onSubmit={async () => {
        if (draft === null || !(await store.saveMemo(draft))) return;
        // Keeps anything typed while the request was running.
        setDraft((current) => (current === draft ? null : current));
      }}
    >
      <label htmlFor="memo" className="font-semibold">
        주간 메모
      </label>
      <textarea
        id="memo"
        className="field min-h-28 flex-1 resize-y"
        maxLength={5000}
        placeholder="이번 주에 기억할 것"
        value={draft ?? saved}
        onChange={(event) => setDraft(event.target.value)}
      />
      <button className="btn self-end" disabled={draft === null || draft === saved}>
        메모 저장
      </button>
    </Form>
  );
}
