"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function SectionNav({ links, label }: { links: readonly (readonly [string, string])[]; label: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="mb-4 flex flex-wrap gap-2">
      {links.map(([href, text], i) => (
        <Link key={href} href={href} className="chip" aria-current={(i === 0 ? path === href : path.startsWith(href)) ? "page" : undefined}>{text}</Link>
      ))}
    </nav>
  );
}
