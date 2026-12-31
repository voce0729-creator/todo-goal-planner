"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Holds server data on the client. `save` shows the optimistic change at once, sends the request and then
 * reloads from the server, so a failed request falls back to what is actually stored.
 * `load` must be a stable function.
 */
export function useSynced<T>(initial: T, load: () => Promise<T>) {
  const [data, setData] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const version = useRef(0);
  const pending = useRef(0);
  // What the server last returned, and the last failure since then.
  const stored = useRef(initial);
  const failure = useRef<string | null>(null);

  const reload = useCallback(async () => {
    const startedAt = version.current;
    const fresh = await load();
    // A save that began meanwhile makes this response outdated. That save reloads when it ends.
    if (startedAt !== version.current) return;
    stored.current = fresh;
    failure.current = null;
    setData(fresh);
  }, [load]);

  // Going back in the browser can show a cached page, so fetch once on mount. If this fails, the page simply keeps
  // the data it was rendered with, and the next save reports any connection problem.
  useEffect(() => {
    reload().catch(() => {});
  }, [reload]);

  /** Resolves to whether the request succeeded. */
  async function save(request: () => Promise<unknown>, optimistic?: (current: T) => T): Promise<boolean> {
    if (pending.current === 0) setError(null);
    version.current++;
    pending.current++;
    if (optimistic) setData(optimistic);

    let saved = true;
    try {
      await request();
    } catch (cause) {
      saved = false;
      failure.current = cause instanceof Error ? cause.message : "요청을 처리하지 못했습니다.";
      setError(failure.current);
    }

    pending.current--;
    if (pending.current === 0) {
      try {
        await reload();
      } catch {
        if (failure.current) {
          setData(stored.current);
          setError(`${failure.current} 화면이 최신이 아닐 수 있으니 새로고침해 주세요.`);
        } else {
          setError("저장했지만 화면을 갱신하지 못했습니다. 새로고침해 주세요.");
        }
      }
    }
    return saved;
  }

  return { data, error, save };
}
