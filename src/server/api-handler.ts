import { z } from "zod";
import { getAuth } from "./auth";
import { AppError } from "./errors";

type Context = { userId: string; request: Request; params: unknown };

function errorResponse(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } }, { status });
}

/** Browsers always send Origin on writes, so a missing or foreign one is refused. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host") ?? new URL(request.url).host;
  return origin !== null && URL.canParse(origin) && new URL(origin).host === host;
}

/** Wraps a data route with the origin check, the session check and uniform error responses. */
export function apiRoute(run: (context: Context) => Promise<Response>) {
  return async (request: Request, { params }: { params: Promise<unknown> }): Promise<Response> => {
    try {
      if (request.method !== "GET" && !isSameOrigin(request)) {
        throw new AppError(403, "FORBIDDEN_ORIGIN", "허용되지 않은 요청입니다.");
      }
      const session = await getAuth().api.getSession({ headers: request.headers });
      if (!session) throw new AppError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");
      return await run({ userId: session.user.id, request, params: await params });
    } catch (error) {
      if (error instanceof AppError) return errorResponse(error.status, error.code, error.message);
      if (error instanceof z.ZodError) {
        return errorResponse(400, "INVALID_INPUT", error.issues[0]?.message ?? "입력값이 올바르지 않습니다.");
      }
      console.error(error);
      return errorResponse(500, "INTERNAL", "서버 오류가 발생했습니다.");
    }
  };
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const body: unknown = await request.json().catch(() => {
    throw new AppError(400, "INVALID_JSON", "요청 형식이 올바르지 않습니다.");
  });
  return schema.parse(body);
}

export const noContent = () => new Response(null, { status: 204 });
