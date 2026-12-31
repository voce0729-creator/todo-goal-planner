import { idParams, updateTodoSchema } from "@/lib/schemas";
import { apiRoute, noContent, readBody } from "@/server/api-handler";
import { deleteTodo, updateTodo } from "@/server/repositories/todos";

export const PATCH = apiRoute(async ({ userId, request, params }) => {
  const { id } = idParams.parse(params);
  return Response.json(await updateTodo(userId, id, await readBody(request, updateTodoSchema)));
});

export const DELETE = apiRoute(async ({ userId, params }) => {
  await deleteTodo(userId, idParams.parse(params).id);
  return noContent();
});
