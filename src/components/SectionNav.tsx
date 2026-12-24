"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [["/auro", "Home"], ["/auro/calendar", "Calendar"], ["/auro/tasks", "Tasks"], ["/auro/repeating", "Repeating"], ["/auro/goals", "Goals"], ["/auro/habits", "Habits"], ["/auro/archive", "Archive"]];

export function SectionNav() {
  const path = usePathname();
  return (
    <nav aria-label="AURO sections" className="mb-4 flex flex-wrap gap-2">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} className="chip" aria-current={(href === "/auro" ? path === href : path.startsWith(href)) ? "page" : undefined}>{label}</Link>
      ))}
    </nav>
  );
}
