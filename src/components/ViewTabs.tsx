import Link from "next/link";
import { VIEWS, type View } from "@/lib/organise";

export function ViewTabs({ view, href }: { view: View; href: (v: View) => string }) {
  return (
    <nav aria-label="Views" className="flex gap-2">
      {VIEWS.map((v) => <Link key={v} href={href(v)} className="chip capitalize" aria-current={v === view ? "page" : undefined}>{v}</Link>)}
    </nav>
  );
}
