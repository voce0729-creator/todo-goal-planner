import { connection } from "next/server";
import { SignUpForm } from "@/features/auth/forms";
import { GithubSignIn } from "@/features/auth/github-sign-in";
import { getGithubCredentials } from "@/server/auth";

export default async function SignUpPage() {
  // Reads the environment at request time, not at build time.
  await connection();
  return (
    <>
      <SignUpForm />
      {getGithubCredentials() && <GithubSignIn />}
    </>
  );
}
