import { Dashboard } from "@/features/dashboard/dashboard";
import { getWeekStart } from "@/lib/week";
import { requireUser } from "@/server/auth";
import { getWeek } from "@/server/repositories/week-plans";

export default async function DashboardPage() {
  const user = await requireUser();
  const weekStart = getWeekStart(new Date());
  return <Dashboard key={weekStart} initial={await getWeek(user.id, weekStart)} />;
}
