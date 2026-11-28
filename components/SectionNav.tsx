"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type Section = "movies" | "tv" | "people" | "awards" | "search";

/** Which top-level section a path belongs to; detail pages count toward their listing's section. */
const sectionRoots: Record<Section, string[]> = {
  movies: ["/discover", "/genres", "/productions", "/company", "/movie"],
  tv: ["/tv"],
  people: ["/people", "/person"],
  awards: ["/awards"],
  search: ["/search"],
};

export function sectionOf(pathname: string): Section | null {
  if (pathname === "/") return "movies";
  const match = (Object.keys(sectionRoots) as Section[]).find((section) =>
    sectionRoots[section].some((root) => pathname === root || pathname.startsWith(`${root}/`)));
  return match ?? null;
}

type NavItem = { href: string; label: string; section: Section };

/** Desktop masthead links, marked with the current section. */
export function PrimaryNav({ label, className, items }: { label: string; className: string; items: NavItem[] }) {
  const current = sectionOf(usePathname() ?? "/");
  return (
    <nav className={className} aria-label={label}>
      {items.map((item) => (
        <Link aria-current={item.section === current ? "page" : undefined} href={item.href} key={item.href}>{item.label}</Link>
      ))}
    </nav>
  );
}

/** The Movies section's own pages, shown as a slim bar under the masthead on its listing pages. */
export function MoviesSubNav({ label, items }: { label: string; items: { href: string; label: string }[] }) {
  const pathname = usePathname() ?? "/";
  if (!items.some((item) => item.href === pathname)) return null;
  return (
    <nav className="section-nav" aria-label={label}>
      <div>
        {items.map((item) => (
          <Link aria-current={item.href === pathname ? "page" : undefined} href={item.href} key={item.href}>{item.label}</Link>
        ))}
      </div>
    </nav>
  );
}
