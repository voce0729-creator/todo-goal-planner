import { ErrorBanner } from "@/components/error-banner";
import { NewPasswordForm, RequestResetForm } from "@/features/auth/forms";

/** The mailed link redirects here with ?token=..., or with ?error=... when it is no longer valid. */
export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token, error } = await searchParams;
  if (typeof token === "string") return <NewPasswordForm token={token} />;
  return (
    <div className="space-y-6">
      <ErrorBanner message={error ? "링크가 만료되었거나 이미 사용되었습니다. 다시 요청해 주세요." : null} />
      <RequestResetForm />
    </div>
  );
}
