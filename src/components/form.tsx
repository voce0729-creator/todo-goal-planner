"use client";

import { type ReactNode, useRef, useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False in the server-rendered page until React has taken it over. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

type FormProps = { className: string; onSubmit: () => Promise<void>; children: ReactNode };

/**
 * Stays disabled until hydration, because React would drop anything typed before that.
 * Ignores further submits while one is running, so a double Enter does not save twice.
 */
export function Form({ className, onSubmit, children }: FormProps) {
  const submitting = useRef(false);
  return (
    <form
      className={className}
      onSubmit={async (event) => {
        event.preventDefault();
        if (submitting.current) return;
        submitting.current = true;
        try {
          await onSubmit();
        } finally {
          submitting.current = false;
        }
      }}
    >
      <fieldset className="contents" disabled={!useHydrated()}>
        {children}
      </fieldset>
    </form>
  );
}
