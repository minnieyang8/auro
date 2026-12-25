import { SectionNav } from "@/components/SectionNav";

const LINKS = [["/dmitri", "Home"], ["/dmitri/courses", "Courses"], ["/dmitri/notes", "Notes"], ["/auro/archive", "Archive"]] as const;

export default function DmitriLayout({ children }: { children: React.ReactNode }) {
  return <><SectionNav links={LINKS} label="DMITRI sections" />{children}</>;
}
