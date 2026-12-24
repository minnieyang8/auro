import { SectionNav } from "@/components/SectionNav";

export default function AuroLayout({ children }: { children: React.ReactNode }) {
  return <><SectionNav />{children}</>;
}
