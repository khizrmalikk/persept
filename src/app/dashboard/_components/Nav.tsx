"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Navigation: a left rail on desktop, a bottom tab bar below 768px (the same
// markup, re-laid-out in CSS). Active item from the current path.

const ITEMS = [
  { href: "/dashboard", label: "Today", icon: "☀" },
  { href: "/dashboard/week", label: "Week", icon: "▦" },
  { href: "/dashboard/spaces", label: "Spaces", icon: "▧" },
  { href: "/dashboard/activity", label: "Activity", icon: "≋" },
  { href: "/dashboard/percy", label: "Percy", icon: "✦" },
] as const;

export function Nav() {
  const pathname = usePathname();
  return (
    <nav className="percy-nav" aria-label="Primary">
      {ITEMS.map((item) => {
        const active =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`percy-nav-item${active ? " is-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <span className="percy-nav-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span className="percy-nav-label">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
