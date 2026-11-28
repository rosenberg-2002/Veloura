"use client";

import { useEffect, useState } from "react";

type ProgrammeIndexProps = {
  label: string;
  items: { id: string; label: string }[];
};

/** Sticky section index; marks the section crossing the middle of the viewport. */
export function ProgrammeIndex({ label, items }: ProgrammeIndexProps) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setActive(entry.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    items.forEach(({ id }) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav className="reference-nav" aria-label={label}>
      <div className="reference-nav-list">
        {items.map((item) => (
          <a key={item.id} href={`#${item.id}`} aria-current={active === item.id ? "location" : undefined}>
            {item.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
