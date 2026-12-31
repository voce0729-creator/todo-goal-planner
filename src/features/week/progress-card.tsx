import { getProgress } from "@/lib/progress";
import type { Todo } from "@/lib/types";

export function ProgressCard({ todos }: { todos: Todo[] }) {
  const { done, total, percent } = getProgress(todos);
  return (
    <section className="card" aria-label="주간 진행률">
      <div className="flex items-baseline justify-between">
        <h2 className="font-semibold">주간 진행률</h2>
        <span className="text-xs text-stone-500">
          {total === 0 ? "아직 할 일이 없어요" : `${total}개 중 ${done}개 완료`}
        </span>
      </div>
      <p className="mt-2 text-4xl font-semibold tabular-nums" data-testid="progress">
        {percent}%
      </p>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-stone-200"
        role="progressbar"
        aria-label="주간 진행률"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full rounded-full bg-teal-700 transition-[width]" style={{ width: `${percent}%` }} />
      </div>
    </section>
  );
}
