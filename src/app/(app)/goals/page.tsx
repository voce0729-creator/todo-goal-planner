import { GoalsView } from "@/features/goals/goals-view";
import { getKoreanYear } from "@/lib/week";
import { requireUser } from "@/server/auth";
import { listYearGoalsWithLinks } from "@/server/repositories/year-goals";

export default async function GoalsPage() {
  const user = await requireUser();
  return <GoalsView initial={await listYearGoalsWithLinks(user.id)} currentYear={getKoreanYear(new Date())} />;
}
