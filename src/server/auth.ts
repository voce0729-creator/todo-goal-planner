import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { cache } from "react";
import { getClient, getDb } from "./db";
import { sendPasswordResetEmail } from "./email";

/** GitHub sign-in is optional: without both variables the button is hidden. */
export function getGithubCredentials() {
  const { GITHUB_CLIENT_ID: clientId, GITHUB_CLIENT_SECRET: clientSecret } = process.env;
  return clientId && clientSecret ? { clientId, clientSecret } : undefined;
}

function createAuth() {
  const github = getGithubCredentials();
  return betterAuth({
    database: mongodbAdapter(getDb(), { client: getClient() }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      sendResetPassword: ({ user, url }) => sendPasswordResetEmail(user.email, url),
    },
    socialProviders: github && { github },
    // Serverless instances do not share memory, so attempts are counted in the database.
    rateLimit: { storage: "database" },
    // Sends mail after the response, so response time does not reveal whether an address is registered.
    advanced: { backgroundTasks: { handler: (task) => after(task) } },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

/** Created on first use so that `next build` needs no database settings. */
export function getAuth() {
  return (auth ??= createAuth());
}

/** For pages: returns the signed-in user or redirects to the login page. Cached per request. */
export const requireUser = cache(async () => {
  // Reading the headers first makes the page dynamic, so `next build` never reaches the database.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) redirect("/login");
  return session.user;
});
