"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { GraduationCap, PanelLeft, Settings, Sun, UserRound, Users, type LucideIcon } from "lucide-react";

type Item = { href: string; label: string; icon: LucideIcon };

const ENVIRONMENT_LINKS: Item[] = [
  { href: "/auro", label: "AURO", icon: Sun },
  { href: "/dmitri", label: "DMITRI", icon: GraduationCap },
  { href: "/goo", label: "GOO", icon: Users },
];
const ACCOUNT_LINKS: Item[] = [
  { href: "/profile", label: "Profile", icon: UserRound },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const env = path.startsWith("/dmitri") ? "dmitri" : path.startsWith("/goo") ? "goo" : "auro";
  const link = ({ href, label, icon: Icon }: Item, withLabel: boolean) => (
    <Link key={href} href={href} className="navlink" aria-current={path === href || path.startsWith(`${href}/`) ? "page" : undefined} aria-label={label}>
      <Icon size={18} aria-hidden />{withLabel && <span>{label}</span>}
    </Link>
  );
  return (
    <div data-env={env} className="canvas md:flex md:gap-4 md:p-4">
      <aside className={`glass sticky top-4 hidden h-[calc(100dvh-2rem)] shrink-0 flex-col gap-1 p-3 md:flex ${collapsed ? "w-20" : "w-56"}`}>
        <button className="navlink" onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed} aria-label="Toggle sidebar"><PanelLeft size={18} aria-hidden /></button>
        <nav aria-label="Environments" className="flex flex-col gap-1">{ENVIRONMENT_LINKS.map((i) => link(i, !collapsed))}</nav>
        <nav aria-label="Account" className="mt-auto flex flex-col gap-1">{ACCOUNT_LINKS.map((i) => link(i, !collapsed))}</nav>
      </aside>
      <main className="mx-auto w-full min-w-0 max-w-4xl flex-1 p-4 pb-28 md:pb-4">{children}</main>
      <nav aria-label="Main" className="glass !bg-white/85 fixed inset-x-2 bottom-3 flex items-center justify-between p-1 md:hidden [&_.navlink]:gap-1 [&_.navlink]:px-2.5">
        {[...ENVIRONMENT_LINKS, ...ACCOUNT_LINKS].map((i) => link(i, ENVIRONMENT_LINKS.includes(i)))}
      </nav>
    </div>
  );
}
