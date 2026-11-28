"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { sectionOf, type Section } from "./SectionNav";

type Tab = { href: string; label: string; section: Section };

// One stroke weight, square caps: the icon set is drawn, not borrowed glyphs.
const icons: Record<Section, string> = {
  movies: "M4 4h16v16H4zM8 4v16M16 4v16M4 8h4M4 12h4M4 16h4M16 8h4M16 12h4M16 16h4",
  tv: "M3 7h18v13H3zM8 3l4 4 4-4",
  people: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 21c.6-4 3.6-6.5 7.5-6.5s6.9 2.5 7.5 6.5",
  awards: "M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM9 10 6 3h4l2 5M15 10l3-7h-4l-2 5",
  search: "M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM15.5 15.5 21 21",
};

/** App-style bottom navigation for phones and small tablets (hidden on desktop by CSS). */
export function MobileTabBar({ label, tabs }: { label: string; tabs: Tab[] }) {
  const current = sectionOf(usePathname() ?? "/");
  return (
    <nav className="tab-bar" aria-label={label}>
      {tabs.map((tab) => (
        <Link aria-current={tab.section === current ? "page" : undefined} href={tab.href} key={tab.href}>
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="22" height="22">
            <path d={icons[tab.section]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" strokeLinejoin="miter" />
          </svg>
          <span>{tab.label}</span>
        </Link>
      ))}
    </nav>
  );
}
