import { SectionNav } from "@/components/SectionNav";

const LINKS = [["/auro", "Home"], ["/auro/calendar", "Calendar"], ["/auro/tasks", "Tasks"], ["/auro/repeating", "Repeating"],
  ["/auro/goals", "Goals"], ["/auro/habits", "Habits"], ["/auro/journal", "Journal"], ["/auro/archive", "Archive"]] as const;

export default function AuroLayout({ children }: { children: React.ReactNode }) {
  return <><SectionNav links={LINKS} label="AURO sections" />{children}</>;
}
