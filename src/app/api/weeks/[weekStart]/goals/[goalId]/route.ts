import { updateWeeklyGoalSchema, weeklyGoalParams } from "@/lib/schemas";
import { apiRoute, noContent, readBody } from "@/server/api-handler";
import { deleteWeeklyGoal, updateWeeklyGoal } from "@/server/repositories/week-plans";

export const PATCH = apiRoute(async ({ userId, request, params }) => {
  const { weekStart, goalId } = weeklyGoalParams.parse(params);
  const input = await readBody(request, updateWeeklyGoalSchema);
  return Response.json(await updateWeeklyGoal(userId, weekStart, goalId, input));
});

export const DELETE = apiRoute(async ({ userId, params }) => {
  const { weekStart, goalId } = weeklyGoalParams.parse(params);
  await deleteWeeklyGoal(userId, weekStart, goalId);
  return noContent();
});
