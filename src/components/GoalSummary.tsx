import Link from "next/link";
import { goalProgress, HORIZONS, type Goal } from "@/lib/goals";

export function GoalSummary({ goal }: { goal: Goal }) {
  const value = goalProgress(goal);
  return (
    <Link href={`/auro/goals/${goal.id}`} className="block min-w-0 break-words">
      <span className={`font-semibold ${goal.completed_at ? "line-through opacity-60" : ""}`}>{goal.title}</span>
      <span className="block text-xs">{[HORIZONS[goal.horizon], goal.target_date && `Target ${goal.target_date}`, goal.category, `${value}%`].filter(Boolean).join(" · ")}</span>
      <progress className="bar" max={100} value={value} aria-label={`${goal.title} progress`} />
    </Link>
  );
}
