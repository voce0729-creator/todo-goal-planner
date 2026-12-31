import { idParams, updateYearGoalSchema } from "@/lib/schemas";
import { apiRoute, noContent, readBody } from "@/server/api-handler";
import { deleteYearGoal, updateYearGoal } from "@/server/repositories/year-goals";

export const PATCH = apiRoute(async ({ userId, request, params }) => {
  const { id } = idParams.parse(params);
  return Response.json(await updateYearGoal(userId, id, await readBody(request, updateYearGoalSchema)));
});

export const DELETE = apiRoute(async ({ userId, params }) => {
  await deleteYearGoal(userId, idParams.parse(params).id);
  return noContent();
});
