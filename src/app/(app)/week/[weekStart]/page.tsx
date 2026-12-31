import { notFound } from "next/navigation";
import { WeekView } from "@/features/week/week-view";
import { isWeekStart } from "@/lib/week";
import { requireUser } from "@/server/auth";
import { getWeek } from "@/server/repositories/week-plans";

export default async function WeekPage({ params }: PageProps<"/week/[weekStart]">) {
  const user = await requireUser();
  const { weekStart } = await params;
  if (!isWeekStart(weekStart)) notFound();
  return <WeekView key={weekStart} initial={await getWeek(user.id, weekStart)} />;
}
