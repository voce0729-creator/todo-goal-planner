import { randomInt, randomUUID } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import { getAuth } from "@/server/auth";

const ORIGIN = "http://localhost:3000";
const cookiesOf = (response: Response) =>
  response.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");
const post = (path: string, body: object) =>
  getAuth().handler(
    new Request(`${ORIGIN}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN },
      body: JSON.stringify(body),
    }),
  );

afterEach(() => vi.unstubAllGlobals());

/** Runs the whole sign-in with GitHub's three endpoints replaced. */
async function signInWithGithub(email: string) {
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.includes("/login/oauth/access_token")) {
      return Response.json({ access_token: "token", token_type: "bearer", scope: "read:user,user:email" });
    }
    if (url.endsWith("/user/emails")) return Response.json([{ email, primary: true, verified: true }]);
    if (url.endsWith("/user")) return Response.json({ id: randomInt(1e9), login: "octo", name: "옥토", email });
    throw new Error(`unexpected request: ${url}`);
  });
  const start = await post("/sign-in/social", { provider: "github", callbackURL: "/", errorCallbackURL: "/login" });
  const { url } = (await start.json()) as { url: string };
  const state = new URL(url).searchParams.get("state");
  return getAuth().handler(
    new Request(`${ORIGIN}/api/auth/callback/github?code=code&state=${state}`, {
      headers: { cookie: cookiesOf(start) },
    }),
  );
}

it("처음 온 GitHub 사용자는 가입되고 로그인된다", async () => {
  const email = `${randomUUID()}@example.com`;
  const response = await signInWithGithub(email);
  expect(new URL(response.headers.get("location")!, ORIGIN).pathname).toBe("/");
  const session = await getAuth().api.getSession({ headers: new Headers({ cookie: cookiesOf(response) }) });
  expect(session?.user).toMatchObject({ email, name: "옥토" });
});

it("이메일 소유를 확인하지 않은 기존 계정에는 GitHub를 연결하지 않는다", async () => {
  const email = `${randomUUID()}@example.com`;
  expect((await post("/sign-up/email", { name: "선점", email, password: "password-1" })).status).toBe(200);
  const response = await signInWithGithub(email);
  const location = new URL(response.headers.get("location")!, ORIGIN);
  expect(location.pathname).toBe("/login");
  expect(location.searchParams.get("error")).toBe("account_not_linked");
  expect(await getAuth().api.getSession({ headers: new Headers({ cookie: cookiesOf(response) }) })).toBeNull();
});
