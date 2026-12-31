import { createWeeklyGoalSchema, weekParams } from "@/lib/schemas";
import { apiRoute, readBody } from "@/server/api-handler";
import { addWeeklyGoal } from "@/server/repositories/week-plans";

export const POST = apiRoute(async ({ userId, request, params }) => {
  const { weekStart } = weekParams.parse(params);
  const input = await readBody(request, createWeeklyGoalSchema);
  return Response.json(await addWeeklyGoal(userId, weekStart, input), { status: 201 });
});
