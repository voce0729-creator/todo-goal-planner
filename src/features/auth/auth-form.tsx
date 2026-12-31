"use client";

import { type ReactNode, useState } from "react";
import { ErrorBanner } from "@/components/error-banner";
import { useHydrated } from "@/components/form";
import { authErrorMessage } from "./auth-client";

const FIELDS = {
  name: { label: "이름", type: "text", autoComplete: "name" },
  email: { label: "이메일", type: "email", autoComplete: "email" },
  password: { label: "비밀번호", type: "password", autoComplete: "current-password" },
  newPassword: { label: "새 비밀번호 (8자 이상)", type: "password", autoComplete: "new-password", minLength: 8 },
} as const;

type FieldName = keyof typeof FIELDS;
type AuthResult = { error: { code?: string; status: number } | null };

type Props<F extends FieldName> = {
  title: string;
  fields: readonly F[];
  submitLabel: string;
  onSubmit: (values: Record<F, string>) => Promise<AuthResult>;
  onSuccess: () => void;
  footer: ReactNode;
};

export function AuthForm<F extends FieldName>({ title, fields, submitLabel, onSubmit, onSuccess, footer }: Props<F>) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hydrated = useHydrated();

  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">{title}</h1>
      <form
        className="space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const values = Object.fromEntries(fields.map((name) => [name, String(data.get(name))]));
          setBusy(true);
          setError(null);
          const result = await onSubmit(values as Record<F, string>).catch(() => ({ error: { status: 0 } }));
          setBusy(false);
          if (result.error) setError(authErrorMessage(result.error));
          else onSuccess();
        }}
      >
        <ErrorBanner message={error} />
        {fields.map((name) => {
          const { label, ...input } = FIELDS[name];
          return (
            <label key={name} className="block space-y-1.5 text-sm font-medium">
              <span>{label}</span>
              <input className="field" name={name} required {...input} />
            </label>
          );
        })}
        {/* Submitting before hydration would be a plain GET that puts the password in the URL. */}
        <button className="btn w-full" disabled={busy || !hydrated}>
          {submitLabel}
        </button>
      </form>
      <div className="mt-6 flex justify-between text-sm text-teal-800">{footer}</div>
    </>
  );
}
