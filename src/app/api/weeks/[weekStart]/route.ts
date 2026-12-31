import { updateWeekSchema, weekParams } from "@/lib/schemas";
import { apiRoute, noContent, readBody } from "@/server/api-handler";
import { getWeek, updateMemo } from "@/server/repositories/week-plans";

export const GET = apiRoute(async ({ userId, params }) =>
  Response.json(await getWeek(userId, weekParams.parse(params).weekStart)),
);

export const PATCH = apiRoute(async ({ userId, request, params }) => {
  const { weekStart } = weekParams.parse(params);
  const { memo } = await readBody(request, updateWeekSchema);
  await updateMemo(userId, weekStart, memo);
  return noContent();
});
