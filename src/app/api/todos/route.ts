import { createTodoSchema } from "@/lib/schemas";
import { apiRoute, readBody } from "@/server/api-handler";
import { createTodo } from "@/server/repositories/todos";

export const POST = apiRoute(async ({ userId, request }) => {
  const input = await readBody(request, createTodoSchema);
  return Response.json(await createTodo(userId, input), { status: 201 });
});
