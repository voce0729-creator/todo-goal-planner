import { createYearGoalSchema } from "@/lib/schemas";
import { apiRoute, readBody } from "@/server/api-handler";
import { createYearGoal, listYearGoalsWithLinks } from "@/server/repositories/year-goals";

export const GET = apiRoute(async ({ userId }) => Response.json(await listYearGoalsWithLinks(userId)));

export const POST = apiRoute(async ({ userId, request }) => {
  const input = await readBody(request, createYearGoalSchema);
  return Response.json(await createYearGoal(userId, input), { status: 201 });
});
