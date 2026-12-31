"use client";

import { useState } from "react";
import { ErrorBanner } from "@/components/error-banner";
import { useHydrated } from "@/components/form";
import { authClient, authErrorMessage } from "./auth-client";

export function GithubSignIn() {
  const [error, setError] = useState<string | null>(null);
  const hydrated = useHydrated();

  return (
    <div className="mt-6 space-y-4 border-t border-stone-200 pt-6">
      <ErrorBanner message={error} />
      <button
        className="w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm font-medium hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-teal-700/40 focus-visible:outline-none disabled:opacity-50"
        disabled={!hydrated}
        onClick={async () => {
          setError(null);
          // On success the client leaves for github.com.
          const result = await authClient.signIn
            .social({ provider: "github", callbackURL: "/", errorCallbackURL: "/login" })
            .catch(() => ({ error: { status: 0 } }));
          if (result.error) setError(authErrorMessage(result.error));
        }}
      >
        GitHub로 계속하기
      </button>
    </div>
  );
}
