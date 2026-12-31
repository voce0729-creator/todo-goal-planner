import { ErrorBanner } from "@/components/error-banner";
import { oauthErrorMessage } from "@/features/auth/oauth-error";
import { LoginForm } from "@/features/auth/forms";
import { GithubSignIn } from "@/features/auth/github-sign-in";
import { getGithubCredentials } from "@/server/auth";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  return (
    <div className="space-y-6">
      <ErrorBanner message={typeof error === "string" ? oauthErrorMessage(error) : null} />
      <div>
        <LoginForm />
        {getGithubCredentials() && <GithubSignIn />}
      </div>
    </div>
  );
}
